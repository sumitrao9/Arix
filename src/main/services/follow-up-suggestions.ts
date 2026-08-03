import { db } from '../db/client'
import { leads, emailTracking, emailTrackingEvents, emailSequences } from '../db/schema'
import { eq, gte, desc } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface FollowUpSuggestion {
  id: string
  leadId: string
  type: 'email' | 'call' | 'meeting' | 'task' | 'wait' | 'enrich' | 'categorize' | 'social'
  priority: 'high' | 'medium' | 'low'
  reason: string
  description: string
  suggestedAction: string
  suggestedContent?: string
  suggestedSubject?: string
  bestTimeToSend?: number
  confidence: number
  createdAt: number
  completed: boolean
  completedAt?: number
}

export interface FollowUpRule {
  id: string
  name: string
  description: string
  trigger: {
    event:
      | 'lead.created'
      | 'email.sent'
      | 'email.opened'
      | 'email.clicked'
      | 'email.replied'
      | 'lead.status_changed'
      | 'time_elapsed'
      | 'no_reply'
    conditions: Record<string, any>
  }
  action: {
    type: FollowUpSuggestion['type']
    priority: FollowUpSuggestion['priority']
    descriptionTemplate: string
    contentTemplate?: string
    subjectTemplate?: string
    delayMinutes?: number
  }
  active: boolean
  priority: number
  createdAt: number
  updatedAt: number
}

export async function generateFollowUpSuggestions(leadId: string): Promise<FollowUpSuggestion[]> {
  const lead = db.select().from(leads).where(eq(leads.id, leadId)).get()
  if (!lead) return []

  const trackingRows = db.select().from(emailTracking).where(eq(emailTracking.leadId, leadId)).all()
  const trackingEvents = db
    .select()
    .from(emailTrackingEvents)
    .where(eq(emailTrackingEvents.leadId, leadId))
    .orderBy(desc(emailTrackingEvents.createdAt))
    .all()
  const sequences = db.select().from(emailSequences).where(eq(emailSequences.leadId, leadId)).all()

  const suggestions: FollowUpSuggestion[] = []
  const now = Date.now()

  if (lead.status === 'New') {
    suggestions.push({
      id: `suggestion-${now}-1`,
      leadId,
      type: 'email',
      priority: 'high',
      reason: 'New lead - no contact yet',
      description: 'Send initial outreach email',
      suggestedAction: 'Send personalized intro email',
      suggestedSubject: `Quick question about ${lead.businessName}`,
      suggestedContent: `Hi,\n\nI came across ${lead.businessName} and wanted to reach out. I specialize in helping companies like yours streamline operations and increase revenue.\n\nWould you be open to a brief 5-minute chat this week?\n\nBest regards`,
      bestTimeToSend: now + 60 * 60 * 1000,
      confidence: 90,
      createdAt: now,
      completed: false
    })
  }

  if (lead.status === 'Contacted' || lead.status === 'Sent') {
    const lastEmail = trackingRows.sort((a, b) => b.createdAt - a.createdAt)[0]
    const lastEvent = trackingEvents[0]

    if (lastEvent && lastEvent.eventType === 'open' && !lastEmail.clicked) {
      suggestions.push({
        id: `suggestion-${now}-2`,
        leadId,
        type: 'email',
        priority: 'high',
        reason: 'Email opened but no clicks',
        description: 'Follow up on opened email with more specific content',
        suggestedAction: 'Send follow-up email with more specific value proposition',
        suggestedSubject: `Following up - specific idea for ${lead.businessName}`,
        suggestedContent: `Hi,\n\nI noticed you opened my previous email. I wanted to share a specific idea that could help ${lead.businessName}.\n\n[Add specific value prop here]\n\nWould you be open to discussing this further?\n\nBest regards`,
        bestTimeToSend: now + 2 * 24 * 60 * 60 * 1000,
        confidence: 75,
        createdAt: now,
        completed: false
      })
    }

    if (lastEvent && lastEvent.eventType === 'click') {
      suggestions.push({
        id: `suggestion-${now}-3`,
        leadId,
        type: 'meeting',
        priority: 'high',
        reason: 'Lead clicked link - high engagement',
        description: 'Schedule a meeting while interest is high',
        suggestedAction: 'Send calendar booking link',
        suggestedSubject: `Let's schedule a time to discuss`,
        suggestedContent: `Hi,\n\nI see you're interested in learning more. Let's schedule a quick call to discuss how I can help ${lead.businessName}.\n\n[Calendar link]\n\nBest regards`,
        bestTimeToSend: now + 30 * 60 * 1000,
        confidence: 85,
        createdAt: now,
        completed: false
      })
    }

    if (lastEvent && lastEvent.eventType === 'reply') {
      suggestions.push({
        id: `suggestion-${now}-4`,
        leadId,
        type: 'call',
        priority: 'high',
        reason: 'Lead replied - high intent signal',
        description: 'Make a phone call to continue the conversation',
        suggestedAction: 'Call lead to discuss next steps',
        suggestedContent: `Call ${lead.phone || 'lead'} to discuss their reply and next steps`,
        bestTimeToSend: now + 2 * 60 * 60 * 1000,
        confidence: 90,
        createdAt: now,
        completed: false
      })
    }

    if (!lastEvent && lastEmail && now - lastEmail.createdAt > 3 * 24 * 60 * 60 * 1000) {
      suggestions.push({
        id: `suggestion-${now}-5`,
        leadId,
        type: 'email',
        priority: 'medium',
        reason: 'No engagement after 3 days',
        description: 'Send a gentle follow-up email',
        suggestedAction: 'Follow up with a different angle',
        suggestedSubject: `Quick follow-up for ${lead.businessName}`,
        suggestedContent: `Hi,\n\nJust wanted to follow up on my previous email. I know things can get busy.\n\nIs this something you're still interested in exploring?\n\nBest regards`,
        bestTimeToSend: now + 24 * 60 * 60 * 1000,
        confidence: 60,
        createdAt: now,
        completed: false
      })
    }

    if (!lastEvent && lastEmail && now - lastEmail.createdAt > 7 * 24 * 60 * 60 * 1000) {
      suggestions.push({
        id: `suggestion-${now}-6`,
        leadId,
        type: 'email',
        priority: 'low',
        reason: 'No engagement after 7 days',
        description: 'Send a break-up email or pause outreach',
        suggestedAction: 'Send final email or mark as paused',
        suggestedSubject: `Last note for ${lead.businessName}`,
        suggestedContent: `Hi,\n\nI'll keep this brief - I've sent a couple of notes about ${lead.businessName}. If the timing isn't right, no worries at all.\n\nFeel free to reach out if things change.\n\nBest regards`,
        bestTimeToSend: now + 7 * 24 * 60 * 60 * 1000,
        confidence: 40,
        createdAt: now,
        completed: false
      })
    }
  }

  if (lead.status === 'Replied') {
    suggestions.push({
      id: `suggestion-${now}-7`,
      leadId,
      type: 'task',
      priority: 'high',
      reason: 'Lead replied - needs human follow-up',
      description: 'Create follow-up task for sales rep',
      suggestedAction: 'Create task to respond to reply',
      suggestedContent: `Lead ${lead.businessName} replied. Check email and respond within 24 hours.`,
      bestTimeToSend: now,
      confidence: 95,
      createdAt: now,
      completed: false
    })
  }

  if (lead.status === 'Interested') {
    suggestions.push({
      id: `suggestion-${now}-8`,
      leadId,
      type: 'meeting',
      priority: 'high',
      reason: 'Lead expressed interest',
      description: 'Schedule a demo or discovery call',
      suggestedAction: 'Send calendar invite for demo',
      suggestedSubject: `Let's schedule your demo`,
      suggestedContent: `Hi,\n\nGreat to hear you're interested! Let's schedule a quick demo to show you how this works.\n\n[Calendar link]\n\nBest regards`,
      bestTimeToSend: now + 60 * 60 * 1000,
      confidence: 95,
      createdAt: now,
      completed: false
    })
  }

  if (lead.status === 'Won' || lead.status === 'Lost') {
    suggestions.push({
      id: `suggestion-${now}-9`,
      leadId,
      type: 'task',
      priority: 'low',
      reason: 'Deal closed - no action needed',
      description: 'Mark as completed or archive',
      suggestedAction: 'Archive lead or create case study request',
      suggestedContent: `Deal ${lead.status}. Consider creating a case study or testimonial request.`,
      bestTimeToSend: now,
      confidence: 100,
      createdAt: now,
      completed: false
    })
  }

  if (trackingEvents.length === 0 && lead.status !== 'New') {
    suggestions.push({
      id: `suggestion-${now}-10`,
      leadId,
      type: 'enrich',
      priority: 'medium',
      reason: 'No tracking data available',
      description: 'Enrich lead with more data',
      suggestedAction: 'Run lead enrichment to gather more data',
      suggestedContent:
        'Run website scrape and social enrichment to gather more data about this lead.',
      bestTimeToSend: now,
      confidence: 50,
      createdAt: now,
      completed: false
    })
  }

  return suggestions.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    return priorityOrder[a.priority] - priorityOrder[b.priority]
  })
}

export async function generateFollowUpRules(): Promise<FollowUpRule[]> {
  const now = Date.now()
  return [
    {
      id: `rule-${now}-1`,
      name: 'New Lead Initial Outreach',
      description: 'Send initial email when lead is created',
      trigger: { event: 'lead.created', conditions: { status: 'New' } },
      action: {
        type: 'email',
        priority: 'high',
        descriptionTemplate: 'Send initial outreach email to {{company}}',
        subjectTemplate: 'Quick question about {{company}}',
        contentTemplate: 'Hi,\n\nI came across {{company}} and wanted to reach out...',
        delayMinutes: 0
      },
      active: true,
      priority: 1,
      createdAt: now,
      updatedAt: now
    },
    {
      id: `rule-${now}-2`,
      name: 'Opened but No Click',
      description: 'Follow up when email is opened but no links clicked',
      trigger: { event: 'email.opened', conditions: { clicked: false } },
      action: {
        type: 'email',
        priority: 'high',
        descriptionTemplate: 'Follow up with opened lead {{company}}',
        subjectTemplate: 'Following up - specific idea for {{company}}',
        contentTemplate: 'Hi,\n\nI noticed you opened my previous email...',
        delayMinutes: 60 * 24
      },
      active: true,
      priority: 2,
      createdAt: now,
      updatedAt: now
    },
    {
      id: `rule-${now}-3`,
      name: 'Clicked Link - High Intent',
      description: 'Schedule meeting when lead clicks link',
      trigger: { event: 'email.clicked', conditions: {} },
      action: {
        type: 'meeting',
        priority: 'high',
        descriptionTemplate: 'Schedule meeting with {{company}}',
        subjectTemplate: "Let's schedule a time to discuss",
        contentTemplate: "Hi,\n\nI see you're interested...",
        delayMinutes: 30
      },
      active: true,
      priority: 3,
      createdAt: now,
      updatedAt: now
    },
    {
      id: `rule-${now}-4`,
      name: 'Replied - High Intent',
      description: 'Call lead when they reply',
      trigger: { event: 'email.replied', conditions: {} },
      action: {
        type: 'call',
        priority: 'high',
        descriptionTemplate: 'Call {{company}} to discuss reply',
        contentTemplate: 'Call to discuss their reply and next steps',
        delayMinutes: 120
      },
      active: true,
      priority: 4,
      createdAt: now,
      updatedAt: now
    },
    {
      id: `rule-${now}-5`,
      name: 'No Reply After 3 Days',
      description: 'Gentle follow-up after 3 days of no response',
      trigger: { event: 'no_reply', conditions: { days: 3 } },
      action: {
        type: 'email',
        priority: 'medium',
        descriptionTemplate: 'Follow up with {{company}} after 3 days',
        subjectTemplate: 'Quick follow-up for {{company}}',
        contentTemplate: 'Hi,\n\nJust wanted to follow up on my previous email...',
        delayMinutes: 60 * 24
      },
      active: true,
      priority: 5,
      createdAt: now,
      updatedAt: now
    },
    {
      id: `rule-${now}-6`,
      name: 'No Reply After 7 Days',
      description: 'Final email or pause after 7 days of no response',
      trigger: { event: 'no_reply', conditions: { days: 7 } },
      action: {
        type: 'email',
        priority: 'low',
        descriptionTemplate: 'Send final email to {{company}}',
        subjectTemplate: 'Last note for {{company}}',
        contentTemplate: "Hi,\n\nI'll keep this brief...",
        delayMinutes: 60 * 24 * 7
      },
      active: true,
      priority: 6,
      createdAt: now,
      updatedAt: now
    }
  ]
}

export async function getFollowUpSuggestionsForLead(leadId: string): Promise<FollowUpSuggestion[]> {
  return generateFollowUpSuggestions(leadId)
}

export async function getTopSuggestedActions(limit: number = 20): Promise<FollowUpSuggestion[]> {
  const allLeads = db.select().from(leads).all()
  const allSuggestions: FollowUpSuggestion[] = []

  for (const lead of allLeads) {
    const suggestions = await generateFollowUpSuggestions(lead.id)
    allSuggestions.push(...suggestions)
  }

  return allSuggestions
    .filter((s) => !s.completed)
    .sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 }
      return priorityOrder[a.priority] - priorityOrder[b.priority]
    })
    .slice(0, limit)
}

export async function markSuggestionCompleted(suggestionId: string): Promise<boolean> {
  try {
    const suggestions = (store.get('followUp.suggestions') as FollowUpSuggestion[]) || []
    const index = suggestions.findIndex((s) => s.id === suggestionId)
    if (index >= 0) {
      suggestions[index].completed = true
      suggestions[index].completedAt = Date.now()
      store.set('followUp.suggestions', suggestions)
      return true
    }
    return false
  } catch {
    return false
  }
}

export async function getFollowUpStats(): Promise<{
  totalSuggestions: number
  completed: number
  pending: number
  byType: Record<string, number>
  byPriority: Record<string, number>
  avgConfidence: number
}> {
  const allSuggestions = (store.get('followUp.suggestions') as FollowUpSuggestion[]) || []
  const pending = allSuggestions.filter((s) => !s.completed)
  const completed = allSuggestions.filter((s) => s.completed)

  const byType: Record<string, number> = {}
  const byPriority: Record<string, number> = {}
  let totalConfidence = 0

  pending.forEach((s) => {
    byType[s.type] = (byType[s.type] || 0) + 1
    byPriority[s.priority] = (byPriority[s.priority] || 0) + 1
    totalConfidence += s.confidence
  })

  return {
    totalSuggestions: allSuggestions.length,
    completed: completed.length,
    pending: pending.length,
    byType,
    byPriority,
    avgConfidence: pending.length > 0 ? Math.round(totalConfidence / pending.length) : 0
  }
}

export async function getFollowUpRules(): Promise<FollowUpRule[]> {
  return await generateFollowUpRules()
}
