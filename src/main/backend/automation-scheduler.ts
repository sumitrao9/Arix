import log from 'electron-log'
import { eventBus } from '../services/event-bus'
import { logger } from './logger'
import { metrics } from './metrics'

/**
 * AutomationScheduler — the Personal OS's central nervous system.
 *
 * Runs periodic background sweeps that:
 *  - Generate brief items from tasks, milestones, tickets
 *  - Send proactive notifications for overdue/critical items
 *  - Auto-archive expired memory entries
 *  - Emit "os:heartbeat" events for plugins to hook into
 *
 * This is NOT the JobQueue (which processes async jobs). It is the
 * recurring orchestration layer that keeps the Personal OS alive.
 */
export interface ScheduledCheck {
  name: string
  intervalMs: number
  run: () => Promise<void>
}

const checks: ScheduledCheck[] = []
const intervals: Record<string, NodeJS.Timeout> = {}

export function registerCheck(check: ScheduledCheck) {
  checks.push(check)
}

/**
 * Scan all task-based systems and synthesize brief items + notifications.
 */
async function scanForBriefItems() {
  const { getTasks } = await import('../services/tasks')
  const { getMilestones } = await import('../services/milestones')
  const { getTickets } = await import('../services/tickets')
  const { addBriefItem, getBriefItems } = await import('../services/executive-brief')
  const { sendNotification } = await import('../services/notification-router')
  const { recall, getPreferences: getMemoryPrefs } = await import('../services/memory-context')

  const now = Date.now()
  let newItems = 0

  // Overdue tasks → brief + notification
  const tasks = getTasks()
  for (const t of tasks) {
    if (t.dueDate && t.dueDate < now && t.status !== 'done' && t.status !== 'cancelled') {
      const existing = getBriefItems({ type: 'deadline', limit: 200 }).find(
        (i) => i.entityId === t.id && !i.dismissed && i.dueAt === t.dueDate
      )
      if (!existing) {
        const item = addBriefItem({
          type: 'deadline',
          title: `Task overdue: ${t.title}`,
          description: t.description || '',
          priority: t.priority === 'urgent' ? 'urgent' : 'high',
          source: 'tasks',
          entityId: t.id,
          dueAt: t.dueDate,
          completedAt: undefined
        })
        newItems++
        if (item.priority === 'urgent' || item.priority === 'high') {
          sendNotification({
            title: `Overdue: ${t.title}`,
            body: `This task was due ${Math.round((now - t.dueDate) / 86400000)} day(s) ago`,
            priority: item.priority,
            category: 'executive',
            source: 'scheduler',
            entityId: t.id
          })
        }
      }
    }
  }

  // Upcoming milestones (due in 24h) → brief
  const milestones = getMilestones()
  const dayMs = 24 * 60 * 60 * 1000
  for (const m of milestones) {
    if (m.dueDate && m.dueDate <= now + dayMs && m.dueDate > now && m.status !== 'completed') {
      const existing = getBriefItems({ type: 'deadline', limit: 500 }).find(
        (i) => i.entityId === m.id && !i.dismissed
      )
      if (!existing) {
        addBriefItem({
          type: 'deadline',
          title: `Milestone due soon: ${m.title}`,
          description: m.description || '',
          priority: m.status === 'in_progress' ? 'high' : 'medium',
          source: 'milestones',
          entityId: m.id,
          dueAt: m.dueDate,
          completedAt: undefined
        })
        newItems++
        sendNotification({
          title: `Due tomorrow: ${m.title}`,
          body: m.description || '',
          priority: 'medium',
          category: 'executive',
          source: 'scheduler',
          entityId: m.id
        })
      }
    }
  }

  // High-urgency tickets → brief
  const tickets = getTickets()
  const urgentTickets = tickets.filter((t) => t.priority === 'urgent' && t.status !== 'closed')
  for (const t of urgentTickets.slice(0, 3)) {
    const existing = getBriefItems({ type: 'priority', limit: 500 }).find(
      (i) => i.entityId === t.id && !i.dismissed
    )
    if (!existing) {
      addBriefItem({
        type: 'priority',
        title: `Urgent ticket: ${t.title}`,
        description: t.description || '',
        priority: 'urgent',
        source: 'tickets',
        entityId: t.id,
        completedAt: undefined
      })
      newItems++
    }
  }

  // Remember key facts from high-value leads (score >= 70)
  // These memories form the basis for future brief insights and context-aware outreach
  const prefs = getMemoryPrefs()
  if (!prefs['auto_memory_leads_done']) {
    const { db } = await import('../db/client')
    const { leads } = await import('../db/schema')
    const { gte } = await import('drizzle-orm')
    const highValueLeads = await db
      .select()
      .from(leads)
      .where(gte(leads.enrichmentScore, 70))
      .limit(50)

    const { remember, recall } = await import('../services/memory-context')
    for (const l of highValueLeads) {
      const memKey = `lead:${l.id}`
      if (recall(memKey)) continue // already stored, skip

      remember({
        type: 'client',
        key: memKey,
        value: {
          id: l.id,
          businessName: l.businessName,
          email: l.email,
          website: l.website,
          score: l.enrichmentScore,
          priority: l.priority,
          status: l.status
        },
        context: `High-value lead (${l.enrichmentScore} score) auto-indexed`,
        tags: ['lead', 'high-value', l.category || 'unknown'],
        importance: 7
      })
    }

    // Mark this initial auto-index as done to avoid reprocessing
    remember({
      type: 'preference',
      key: 'auto_memory_leads_done',
      value: true,
      tags: ['system', 'preference'],
      importance: 9
    })
  }

  if (newItems > 0) {
    metrics.increment('scheduler.brief_items_generated', { count: String(newItems) })
    eventBus.publish('os:brief:updated', { count: newItems })
  }
}

/**
 * Housekeeping: archive old brief items and clean expired memories.
 */
async function runCleanup() {
  const { cleanupOldBriefItems } = await import('../services/executive-brief')
  const { cleanupExpiredMemories } = await import('../services/memory-context')

  cleanupOldBriefItems(30)
  cleanupExpiredMemories()
  metrics.increment('scheduler.cleanup:ran')
}

function registerDefaultChecks() {
  registerCheck({
    name: 'brief-scan',
    intervalMs: 60_000, // every minute
    run: scanForBriefItems
  })

  registerCheck({
    name: 'cleanup',
    intervalMs: 6 * 60 * 60 * 1000, // every 6 hours
    run: runCleanup
  })
}

let isStarted = false

export function startAutomationScheduler() {
  if (isStarted) {
    logger.debug('Automation scheduler already started', { module: 'scheduler' })
    return
  }
  isStarted = true
  registerDefaultChecks()

  for (const check of checks) {
    intervals[check.name] = setInterval(async () => {
      try {
        await check.run()
      } catch (err: any) {
        logger.error(`Scheduler check "${check.name}" failed`, {
          module: 'scheduler',
          action: check.name,
          error: err
        })
        metrics.increment('scheduler.check_failed', { check: check.name })
      }
    }, check.intervalMs)

    // Run immediately on first start (after a small startup delay)
    setTimeout(() => {
      check.run().catch((err) => {
        log.error(`Initial run of "${check.name}" failed:`, err)
      })
    }, 5000)
  }

  logger.info('Automation scheduler started', {
    module: 'scheduler',
    action: 'start',
    checks: checks.length
  })

  eventBus.publish('scheduler:started', { checks: checks.length })
}

export function stopAutomationScheduler() {
  for (const name of Object.keys(intervals)) {
    clearInterval(intervals[name])
    delete intervals[name]
  }
  isStarted = false
  logger.info('Automation scheduler stopped', { module: 'scheduler', action: 'stop' })
  eventBus.publish('scheduler:stopped', {})
}
