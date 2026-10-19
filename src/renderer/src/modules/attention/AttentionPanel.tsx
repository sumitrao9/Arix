import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { List } from 'react-window'
import { BellAlertIcon, FlagIcon, ClockIcon, BoltIcon } from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'

/** Fixed row height the list is virtualized against -- see the Row component. */
const ROW_HEIGHT = 52

/**
 * Notifications, Executive Brief and Activity were three feeds answering the
 * same question: what happened, and what needs me? Splitting them meant
 * checking three places to be sure nothing was missed -- the opposite of what
 * a feed is for.
 *
 * This merges them into one stream ordered by time, filtered by kind, with
 * priority surfaced so urgent items lead regardless of source.
 */

type Kind = 'notification' | 'brief' | 'activity'

interface Item {
  id: string
  kind: Kind
  title: string
  detail?: string
  when: number
  priority?: string
  /** Notifications and brief items can be acted on; activity is a record. */
  actionable: boolean
  read?: boolean
}

const KIND_ICON: Record<Kind, React.ComponentType<any>> = {
  notification: BellAlertIcon,
  brief: FlagIcon,
  activity: BoltIcon
}

const KIND_LABEL: Record<Kind, string> = {
  notification: 'Notification',
  brief: 'Brief',
  activity: 'Activity'
}

const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 }

function priorityColor(p?: string): string {
  switch (p) {
    case 'urgent':
      return 'var(--arix-danger)'
    case 'high':
      return 'var(--arix-warning)'
    case 'medium':
      return 'var(--arix-info)'
    default:
      return 'var(--arix-text-tertiary)'
  }
}

function formatWhen(ts: number): string {
  if (!ts) return '—'
  const diff = Date.now() - ts
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return new Date(ts).toLocaleDateString()
}

/** Handlers here use two response conventions; accept both. */
function unwrap(res: any, ...keys: string[]): any[] {
  if (!res) return []
  if (Array.isArray(res.data)) return res.data
  for (const k of keys) if (Array.isArray(res[k])) return res[k]
  return []
}

interface RowProps {
  items: Item[]
  onDismiss: (item: Item) => void
}

/**
 * A single feed row, rendered by react-window's List at a fixed ROW_HEIGHT.
 * Content that would previously wrap onto a second line now truncates
 * instead -- required for virtualization to keep every row the same height,
 * and a reasonable trade for a feed that's meant to be scanned, not read.
 */
function Row({
  index,
  style,
  items,
  onDismiss
}: { index: number; style: React.CSSProperties } & RowProps) {
  const item = items[index]
  const Icon = KIND_ICON[item.kind]
  return (
    <div
      style={{ ...style, borderBottom: '1px solid var(--arix-border)' }}
      className="px-6 flex items-center gap-3"
    >
      <Icon className="h-4 w-4 shrink-0" style={{ color: priorityColor(item.priority) }} />
      <div className="min-w-0 flex-1 basis-40">
        <p
          className="text-sm truncate"
          style={{
            color: 'var(--arix-text-primary)',
            fontWeight: item.read === false ? 600 : 400,
            textTransform: item.kind === 'activity' ? 'capitalize' : 'none'
          }}
        >
          {item.title}
        </p>
        {item.detail && (
          <p className="text-xs truncate" style={{ color: 'var(--arix-text-secondary)' }}>
            {KIND_LABEL[item.kind]} · {item.detail}
          </p>
        )}
      </div>
      {item.priority && item.priority !== 'low' && (
        <span
          className="text-xs shrink-0 uppercase tracking-wide"
          style={{ color: priorityColor(item.priority) }}
        >
          {item.priority}
        </span>
      )}
      <span
        className="text-xs shrink-0 whitespace-nowrap flex items-center gap-1"
        style={{ color: 'var(--arix-text-tertiary)' }}
      >
        <ClockIcon className="h-3 w-3" />
        {formatWhen(item.when)}
      </span>
      {item.actionable && (
        <button
          onClick={() => onDismiss(item)}
          className="text-xs shrink-0 px-2 py-0.5 rounded"
          style={{ border: '1px solid var(--arix-border)', color: 'var(--arix-text-secondary)' }}
        >
          Dismiss
        </button>
      )}
    </div>
  )
}

export const AttentionPanel: React.FC = () => {
  const [items, setItems] = useState<Item[]>([])
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const ipc = (window as any).electron?.ipcRenderer
    try {
      const [notifRes, briefRes, actRes] = await Promise.all([
        ipc?.invoke('notifications:list', {}).catch(() => null),
        ipc?.invoke('brief:list', {}).catch(() => null),
        ipc?.invoke('activity:list', {}).catch(() => null)
      ])

      const collected: Item[] = []

      for (const n of unwrap(notifRes, 'notifications')) {
        if (n.dismissed) continue
        collected.push({
          id: `notification-${n.id}`,
          kind: 'notification',
          title: n.title,
          detail: n.body,
          when: n.createdAt,
          priority: n.priority,
          actionable: true,
          read: n.read
        })
      }

      for (const b of unwrap(briefRes, 'items')) {
        if (b.dismissed || b.completedAt) continue
        collected.push({
          id: `brief-${b.id}`,
          kind: 'brief',
          title: b.title,
          detail: b.description,
          when: b.dueAt || b.createdAt,
          priority: b.priority,
          actionable: true
        })
      }

      for (const a of unwrap(actRes, 'items')) {
        collected.push({
          id: `activity-${a.id}`,
          kind: 'activity',
          title: (a.type || 'activity').replace(/_/g, ' '),
          detail: a.actor ? `by ${a.actor}` : undefined,
          when: a.createdAt,
          actionable: false
        })
      }

      // Urgent things lead regardless of which feed produced them; everything
      // else falls back to newest first.
      collected.sort((a, b) => {
        const pa = PRIORITY_RANK[a.priority ?? ''] ?? 9
        const pb = PRIORITY_RANK[b.priority ?? ''] ?? 9
        return pa - pb || b.when - a.when
      })
      setItems(collected)
    } catch (e: any) {
      setError(e?.message || 'Failed to load')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const dismiss = useCallback(async (item: Item) => {
    const ipc = (window as any).electron?.ipcRenderer
    const rawId = item.id.replace(/^(notification|brief)-/, '')
    try {
      if (item.kind === 'notification') await ipc?.invoke('notifications:dismiss', { id: rawId })
      else if (item.kind === 'brief') await ipc?.invoke('brief:dismiss', { id: rawId })
      setItems((prev) => prev.filter((i) => i.id !== item.id))
    } catch {
      /* leave the row in place if the backend refused */
    }
  }, [])

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.kind === filter)),
    [items, filter]
  )

  const counts = useMemo(
    () => ({
      all: items.length,
      notification: items.filter((i) => i.kind === 'notification').length,
      brief: items.filter((i) => i.kind === 'brief').length,
      activity: items.filter((i) => i.kind === 'activity').length
    }),
    [items]
  )

  const chips: Array<{ id: 'all' | Kind; label: string }> = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'notification', label: `Alerts (${counts.notification})` },
    { id: 'brief', label: `Brief (${counts.brief})` },
    { id: 'activity', label: `Activity (${counts.activity})` }
  ]

  return (
    <PanelShell
      title="Attention"
      subtitle="Alerts, daily brief and activity in one stream"
      icon={<BellAlertIcon className="h-5 w-5" />}
      loading={loading}
      error={error}
      empty={!loading && !error && visible.length === 0}
      emptyMessage="Nothing needs your attention."
      scroll={false}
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
        <div className="flex items-center gap-2 flex-wrap">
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
        </div>
      }
    >
      <List<RowProps>
        rowComponent={Row}
        rowCount={visible.length}
        rowHeight={ROW_HEIGHT}
        rowProps={{ items: visible, onDismiss: dismiss }}
        style={{ height: '100%' }}
      />
    </PanelShell>
  )
}

export default AttentionPanel
