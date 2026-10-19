import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  CircleStackIcon,
  ArrowUpTrayIcon,
  ArrowDownTrayIcon,
  SparklesIcon,
  DocumentDuplicateIcon
} from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'

/**
 * Enrichment, Dedupe and Bulk Operations were three destinations for one
 * activity: changing lead data in bulk. Each kept its own history and its own
 * idea of "what just happened to my leads", so there was no single place to
 * answer that question.
 *
 * This merges them into one operations log -- imports, exports and dedupe
 * runs on a single timeline -- with the actions that create new operations in
 * the header. Same treatment DealsPaperworkPanel gives paperwork stages.
 */

type Kind = 'import' | 'export' | 'dedupe'

interface Operation {
  id: string
  kind: Kind
  title: string
  when: number
  status: string
  rows?: number
  detail?: string
}

const KIND_ICON: Record<Kind, React.ComponentType<any>> = {
  import: ArrowUpTrayIcon,
  export: ArrowDownTrayIcon,
  dedupe: DocumentDuplicateIcon
}

const KIND_LABEL: Record<Kind, string> = {
  import: 'Import',
  export: 'Export',
  dedupe: 'Dedupe'
}

function statusColor(status: string): string {
  const s = (status || '').toLowerCase()
  if (['failed', 'error', 'cancelled'].includes(s)) return 'var(--arix-danger)'
  if (['completed', 'complete', 'success'].includes(s)) return 'var(--arix-success)'
  if (['running', 'processing', 'pending'].includes(s)) return 'var(--arix-warning)'
  return 'var(--arix-text-secondary)'
}

function formatWhen(ts: number): string {
  if (!ts || Number.isNaN(ts)) return '—'
  return new Date(ts).toLocaleString()
}

export const DataOperationsPanel: React.FC = () => {
  const [ops, setOps] = useState<Operation[]>([])
  const [stats, setStats] = useState<{ totalImported: number; totalExported: number } | null>(null)
  const [duplicateGroups, setDuplicateGroups] = useState(0)
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const ipc = (window as any).electron?.ipcRenderer
    try {
      const [historyRes, statsRes, dupRes] = await Promise.all([
        ipc?.invoke('bulk:getHistory', {}).catch(() => null),
        ipc?.invoke('bulk:getStats').catch(() => null),
        ipc?.invoke('leads:listDuplicates').catch(() => null)
      ])

      const collected: Operation[] = []
      for (const j of historyRes?.imports ?? []) {
        collected.push({
          id: `import-${j.id}`,
          kind: 'import',
          title: j.name || 'Import',
          when: j.completedAt || j.startedAt || j.createdAt,
          status: j.status,
          rows: j.importedRows,
          detail: j.errorRows ? `${j.errorRows} errors` : undefined
        })
      }
      for (const j of historyRes?.exports ?? []) {
        collected.push({
          id: `export-${j.id}`,
          kind: 'export',
          title: j.name || 'Export',
          when: j.completedAt || j.startedAt || j.createdAt,
          status: j.status,
          rows: j.exportedRows
        })
      }
      collected.sort((a, b) => b.when - a.when)
      setOps(collected)

      if (statsRes?.stats) {
        setStats({
          totalImported: statsRes.stats.totalImported ?? 0,
          totalExported: statsRes.stats.totalExported ?? 0
        })
      }
      setDuplicateGroups((dupRes?.groups ?? []).length)
    } catch (e: any) {
      setError(e?.message || 'Failed to load operations')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const runDedupe = useCallback(async () => {
    setBusy('dedupe')
    try {
      const ipc = (window as any).electron?.ipcRenderer
      await ipc?.invoke('leads:dedupe', { threshold: 0.8 })
      await load()
    } catch (e: any) {
      setError(e?.message || 'Dedupe failed')
    }
    setBusy(null)
  }, [load])

  const visible = useMemo(
    () => (filter === 'all' ? ops : ops.filter((o) => o.kind === filter)),
    [ops, filter]
  )

  const counts = useMemo(
    () => ({
      all: ops.length,
      import: ops.filter((o) => o.kind === 'import').length,
      export: ops.filter((o) => o.kind === 'export').length,
      dedupe: ops.filter((o) => o.kind === 'dedupe').length
    }),
    [ops]
  )

  const chips: Array<{ id: 'all' | Kind; label: string }> = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'import', label: `Imports (${counts.import})` },
    { id: 'export', label: `Exports (${counts.export})` }
  ]

  return (
    <PanelShell
      title="Data Operations"
      subtitle="Imports, exports, enrichment and deduplication in one log"
      icon={<CircleStackIcon className="h-5 w-5" />}
      loading={loading}
      error={error}
      empty={!loading && !error && visible.length === 0}
      emptyMessage="No data operations recorded yet."
      actions={
        <>
          <button
            onClick={runDedupe}
            disabled={busy === 'dedupe'}
            className="px-3 py-1.5 text-xs rounded disabled:opacity-50"
            style={{ border: '1px solid var(--arix-border)', color: 'var(--arix-text-primary)' }}
          >
            <SparklesIcon className="h-3.5 w-3.5 inline mr-1" />
            {busy === 'dedupe' ? 'Merging…' : 'Run dedupe'}
          </button>
          <button
            onClick={load}
            className="px-3 py-1.5 text-xs rounded"
            style={{ background: 'var(--arix-accent)', color: 'var(--arix-on-accent)' }}
          >
            Refresh
          </button>
        </>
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
            {stats && (
              <>
                <span>{stats.totalImported.toLocaleString()} imported</span>
                <span>{stats.totalExported.toLocaleString()} exported</span>
              </>
            )}
            {duplicateGroups > 0 && (
              <span style={{ color: 'var(--arix-warning)' }}>
                {duplicateGroups} duplicate {duplicateGroups === 1 ? 'group' : 'groups'}
              </span>
            )}
          </span>
        </div>
      }
    >
      <ul className="divide-y" style={{ borderColor: 'var(--arix-border)' }}>
        {visible.map((op) => {
          const Icon = KIND_ICON[op.kind]
          return (
            <li key={op.id} className="px-6 py-3 flex items-center gap-3 flex-wrap">
              <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--arix-text-tertiary)' }} />
              <div className="min-w-0 flex-1 basis-40">
                <p
                  className="text-sm font-medium truncate"
                  style={{ color: 'var(--arix-text-primary)' }}
                >
                  {op.title}
                </p>
                <p className="text-xs truncate" style={{ color: 'var(--arix-text-secondary)' }}>
                  {KIND_LABEL[op.kind]}
                  {typeof op.rows === 'number' ? ` · ${op.rows.toLocaleString()} rows` : ''}
                  {op.detail ? ` · ${op.detail}` : ''}
                </p>
              </div>
              <span className="text-xs shrink-0" style={{ color: statusColor(op.status) }}>
                {op.status}
              </span>
              <span
                className="text-xs shrink-0 whitespace-nowrap ml-auto"
                style={{ color: 'var(--arix-text-tertiary)' }}
              >
                {formatWhen(op.when)}
              </span>
            </li>
          )
        })}
      </ul>
    </PanelShell>
  )
}

export default DataOperationsPanel
