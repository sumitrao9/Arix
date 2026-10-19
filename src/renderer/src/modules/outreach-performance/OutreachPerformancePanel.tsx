import React, { useState, useEffect, useCallback } from 'react'
import { ChartBarIcon, LinkIcon } from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'

/**
 * Replaces three separate destinations that all answered "how is my outreach
 * doing?": Email Tracking, Campaign Analytics and Deliverability.
 *
 * Those panels invented their numbers -- Campaign Analytics and A/B Campaigns
 * generated sends, opens and clicks with Math.random(), and Deliverability
 * read only from localStorage. Meanwhile the real figures already existed
 * behind tracking:stats and tracking:topLinks and nothing surfaced them.
 * This panel reports the real ones and shows nothing when there is nothing
 * to show, rather than fabricating a plausible dashboard.
 */

interface Stats {
  totalSent: number
  totalOpened: number
  totalClicked: number
  totalReplied: number
  openRate: number
  clickRate: number
  replyRate: number
  recentEvents?: Array<{ eventType?: string; createdAt?: number; messageId?: string }>
}

interface LinkRow {
  url: string
  clicks: number
}

const Metric: React.FC<{ label: string; value: string; hint?: string }> = ({
  label,
  value,
  hint
}) => (
  <div
    className="flex-1 min-w-[120px] rounded px-4 py-3"
    style={{ border: '1px solid var(--arix-border)', background: 'var(--arix-surface)' }}
  >
    <p className="text-xs" style={{ color: 'var(--arix-text-secondary)' }}>
      {label}
    </p>
    <p className="text-xl font-semibold mt-1" style={{ color: 'var(--arix-text-primary)' }}>
      {value}
    </p>
    {hint && (
      <p className="text-xs mt-0.5" style={{ color: 'var(--arix-text-tertiary)' }}>
        {hint}
      </p>
    )}
  </div>
)

export const OutreachPerformancePanel: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null)
  const [links, setLinks] = useState<LinkRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const ipc = (window as any).electron?.ipcRenderer
    try {
      const [statsRes, linkRes] = await Promise.all([
        ipc?.invoke('tracking:stats').catch(() => null),
        ipc?.invoke('tracking:topLinks', { limit: 10 }).catch(() => null)
      ])
      if (statsRes?.success === false) throw new Error(statsRes.error || 'Tracking unavailable')
      setStats(statsRes?.stats ?? null)
      setLinks(linkRes?.links ?? [])
    } catch (e: any) {
      setError(e?.message || 'Failed to load outreach performance')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const nothingTracked = !stats || stats.totalSent === 0

  return (
    <PanelShell
      title="Outreach Performance"
      subtitle="Opens, clicks and replies measured from real tracking data"
      icon={<ChartBarIcon className="h-5 w-5" />}
      loading={loading}
      error={error}
      empty={!loading && !error && nothingTracked}
      emptyMessage="No tracked sends yet. Performance appears once tracked emails go out."
      actions={
        <button
          onClick={load}
          className="px-3 py-1.5 text-xs rounded"
          style={{ background: 'var(--arix-accent)', color: 'var(--arix-on-accent)' }}
        >
          Refresh
        </button>
      }
    >
      <div className="p-6 flex flex-col gap-6">
        <div className="flex gap-3 flex-wrap">
          <Metric label="Sent" value={(stats?.totalSent ?? 0).toLocaleString()} />
          <Metric
            label="Open rate"
            value={`${stats?.openRate ?? 0}%`}
            hint={`${(stats?.totalOpened ?? 0).toLocaleString()} opens`}
          />
          <Metric
            label="Click rate"
            value={`${stats?.clickRate ?? 0}%`}
            hint={`${(stats?.totalClicked ?? 0).toLocaleString()} clicks`}
          />
          <Metric
            label="Reply rate"
            value={`${stats?.replyRate ?? 0}%`}
            hint={`${(stats?.totalReplied ?? 0).toLocaleString()} replies`}
          />
        </div>

        <section>
          <h2
            className="text-xs font-semibold mb-2 flex items-center gap-1.5"
            style={{ color: 'var(--arix-text-secondary)' }}
          >
            <LinkIcon className="h-3.5 w-3.5" /> Most clicked links
          </h2>
          {links.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--arix-text-tertiary)' }}>
              No link clicks recorded yet.
            </p>
          ) : (
            <ul className="divide-y rounded" style={{ borderColor: 'var(--arix-border)' }}>
              {links.map((l) => (
                <li key={l.url} className="py-2 flex items-center gap-3">
                  <span
                    className="text-xs truncate flex-1"
                    style={{ color: 'var(--arix-text-primary)' }}
                    title={l.url}
                  >
                    {l.url}
                  </span>
                  <span
                    className="text-xs shrink-0 tabular-nums"
                    style={{ color: 'var(--arix-text-secondary)' }}
                  >
                    {l.clicks.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PanelShell>
  )
}

export default OutreachPerformancePanel
