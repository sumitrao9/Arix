import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { CheckCircleIcon, FlagIcon, ClockIcon, PlayIcon, StopIcon } from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'

/**
 * Tasks, Milestones and Time Tracking were three destinations for one thing:
 * work with a status and a clock. A milestone is a task with a wider scope; a
 * time entry is the record of doing one. Keeping them apart meant no single
 * answer to "what am I working on and how long has it taken".
 *
 * One list, filtered by kind, sorted so overdue work leads.
 */

type Kind = 'task' | 'milestone' | 'time'

interface WorkItem {
  id: string
  kind: Kind
  title: string
  detail?: string
  due: number | null
  status: string
  minutes?: number | null
  running?: boolean
}

const KIND_ICON: Record<Kind, React.ComponentType<any>> = {
  task: CheckCircleIcon,
  milestone: FlagIcon,
  time: ClockIcon
}

const KIND_LABEL: Record<Kind, string> = {
  task: 'Task',
  milestone: 'Milestone',
  time: 'Time entry'
}

function statusColor(status: string): string {
  const s = (status || '').toLowerCase()
  if (['done', 'completed', 'complete'].includes(s)) return 'var(--arix-success)'
  if (['blocked', 'overdue', 'cancelled'].includes(s)) return 'var(--arix-danger)'
  if (['in_progress', 'active', 'running'].includes(s)) return 'var(--arix-warning)'
  return 'var(--arix-text-secondary)'
}

function formatDue(ts: number | null): string {
  if (!ts) return '—'
  const d = new Date(ts)
  const overdue = ts < Date.now()
  return `${overdue ? 'Overdue · ' : ''}${d.toLocaleDateString()}`
}

function formatDuration(mins?: number | null): string {
  if (!mins && mins !== 0) return ''
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

function unwrap(res: any, ...keys: string[]): any[] {
  if (!res) return []
  if (Array.isArray(res.data)) return res.data
  for (const k of keys) if (Array.isArray(res[k])) return res[k]
  return []
}

export const WorkPanel: React.FC = () => {
  const [items, setItems] = useState<WorkItem[]>([])
  const [totalMinutes, setTotalMinutes] = useState<number | null>(null)
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const ipc = (window as any).electron?.ipcRenderer
    try {
      const [taskRes, msRes, timeRes, statsRes] = await Promise.all([
        ipc?.invoke('tasks:list', {}).catch(() => null),
        ipc?.invoke('milestones:list', {}).catch(() => null),
        ipc?.invoke('time:list', {}).catch(() => null),
        ipc?.invoke('time:stats', {}).catch(() => null)
      ])

      const collected: WorkItem[] = []

      for (const t of unwrap(taskRes, 'tasks')) {
        collected.push({
          id: `task-${t.id}`,
          kind: 'task',
          title: t.title,
          detail: t.assignee || undefined,
          due: t.dueDate ?? null,
          status: t.completedAt ? 'done' : t.status
        })
      }

      for (const m of unwrap(msRes, 'milestones')) {
        collected.push({
          id: `milestone-${m.id}`,
          kind: 'milestone',
          title: m.title,
          detail: m.description || undefined,
          due: m.dueDate ?? null,
          status: m.completedAt ? 'done' : m.status
        })
      }

      for (const e of unwrap(timeRes, 'entries')) {
        collected.push({
          id: `time-${e.id}`,
          kind: 'time',
          title: e.description || 'Time entry',
          detail: e.billable ? 'billable' : undefined,
          due: e.startTime ?? null,
          status: e.endTime ? 'logged' : 'running',
          minutes: e.durationMinutes,
          running: !e.endTime
        })
      }

      // Anything with a due date leads, soonest (and overdue) first; undated
      // work follows.
      collected.sort((a, b) => {
        if (a.due && b.due) return a.due - b.due
        if (a.due) return -1
        if (b.due) return 1
        return 0
      })
      setItems(collected)
      setTotalMinutes(statsRes?.stats?.totalMinutes ?? null)
    } catch (e: any) {
      setError(e?.message || 'Failed to load work')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const stopTimer = useCallback(
    async (item: WorkItem) => {
      const ipc = (window as any).electron?.ipcRenderer
      try {
        await ipc?.invoke('time:stop', { id: item.id.replace(/^time-/, '') })
        await load()
      } catch {
        /* backend refused - leave state as-is */
      }
    },
    [load]
  )

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.kind === filter)),
    [items, filter]
  )

  const counts = useMemo(
    () => ({
      all: items.length,
      task: items.filter((i) => i.kind === 'task').length,
      milestone: items.filter((i) => i.kind === 'milestone').length,
      time: items.filter((i) => i.kind === 'time').length
    }),
    [items]
  )

  const overdue = useMemo(
    () => items.filter((i) => i.due && i.due < Date.now() && i.status !== 'done').length,
    [items]
  )

  const chips: Array<{ id: 'all' | Kind; label: string }> = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'task', label: `Tasks (${counts.task})` },
    { id: 'milestone', label: `Milestones (${counts.milestone})` },
    { id: 'time', label: `Time (${counts.time})` }
  ]

  return (
    <PanelShell
      title="Work"
      subtitle="Tasks, milestones and tracked time in one place"
      icon={<CheckCircleIcon className="h-5 w-5" />}
      loading={loading}
      error={error}
      empty={!loading && !error && visible.length === 0}
      emptyMessage="No work tracked yet."
      actions={
        <button
          onClick={load}
          className="px-3 py-1.5 text-xs rounded"
          style={{ background: 'var(--arix-accent)', color: 'var(--arix-on-accent)' }}
        >
          Refresh
        </button>
      }
      toolbar={
        <div className="flex items-center gap-2 flex-wrap w-full">
          {chips.map((c) => (
            <button
              key={c.id}
              onClick={() => setFilter(c.id)}
              className="px-2.5 py-1 text-xs rounded"
              style={{
                background: filter === c.id ? 'var(--arix-accent)' : 'transparent',
                color: filter === c.id ? 'var(--arix-on-accent)' : 'var(--arix-text-secondary)',
                border: `1px solid ${filter === c.id ? 'var(--arix-accent)' : 'var(--arix-border)'}`
              }}
            >
              {c.label}
            </button>
          ))}
          <span
            className="ml-auto text-xs flex items-center gap-3"
            style={{ color: 'var(--arix-text-tertiary)' }}
          >
            {overdue > 0 && <span style={{ color: 'var(--arix-danger)' }}>{overdue} overdue</span>}
            {totalMinutes !== null && <span>{formatDuration(totalMinutes)} tracked</span>}
          </span>
        </div>
      }
    >
      <ul className="divide-y" style={{ borderColor: 'var(--arix-border)' }}>
        {visible.map((item) => {
          const Icon = KIND_ICON[item.kind]
          const isOverdue = !!item.due && item.due < Date.now() && item.status !== 'done'
          return (
            <li key={item.id} className="px-6 py-3 flex items-center gap-3 flex-wrap">
              <Icon className="h-4 w-4 shrink-0" style={{ color: statusColor(item.status) }} />
              <div className="min-w-0 flex-1 basis-40">
                <p
                  className="text-sm font-medium truncate"
                  style={{ color: 'var(--arix-text-primary)' }}
                >
                  {item.title}
                </p>
                <p className="text-xs truncate" style={{ color: 'var(--arix-text-secondary)' }}>
                  {KIND_LABEL[item.kind]}
                  {item.detail ? ` · ${item.detail}` : ''}
                  {item.minutes ? ` · ${formatDuration(item.minutes)}` : ''}
                </p>
              </div>
              {item.running && (
                <button
                  onClick={() => stopTimer(item)}
                  className="text-xs shrink-0 px-2 py-0.5 rounded flex items-center gap-1"
                  style={{ border: '1px solid var(--arix-border)', color: 'var(--arix-warning)' }}
                >
                  <StopIcon className="h-3 w-3" /> Stop
                </button>
              )}
              <span className="text-xs shrink-0" style={{ color: statusColor(item.status) }}>
                {item.status}
              </span>
              <span
                className="text-xs shrink-0 whitespace-nowrap ml-auto"
                style={{ color: isOverdue ? 'var(--arix-danger)' : 'var(--arix-text-tertiary)' }}
              >
                {formatDue(item.due)}
              </span>
            </li>
          )
        })}
      </ul>
    </PanelShell>
  )
}

export default WorkPanel
