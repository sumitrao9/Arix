import React, { useState, useEffect, useCallback } from 'react'
import { ArrowUpTrayIcon, ArrowDownTrayIcon, ClockIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Tab = 'import' | 'export' | 'history'

export const BulkOperationsPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('import')
  const [stats, setStats] = useState<any>(null)
  const [history, setHistory] = useState<{ imports: any[]; exports: any[] }>({
    imports: [],
    exports: []
  })
  const [fields, setFields] = useState<string[]>([])
  const [formats, setFormats] = useState<string[]>([])
  const [importContent, setImportContent] = useState('')
  const [preview, setPreview] = useState<any>(null)
  const [selectedFields, setSelectedFields] = useState<string[]>([])
  const [exportFormat, setExportFormat] = useState('csv')
  const [isLoading, setIsLoading] = useState(true)
  const [isRunning, setIsRunning] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [statsRes, historyRes, fieldsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('bulk:getStats'),
        window.electron?.ipcRenderer.invoke('bulk:getHistory', {}),
        window.electron?.ipcRenderer.invoke('bulk:getFields')
      ])
      if (statsRes?.success) setStats(statsRes.stats)
      if (historyRes?.success)
        setHistory({ imports: historyRes.imports || [], exports: historyRes.exports || [] })
      if (fieldsRes?.success) {
        setFields(fieldsRes.fields || [])
        setFormats(fieldsRes.formats || ['csv', 'json'])
        setSelectedFields((fieldsRes.fields || []).slice(0, 6))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handlePreview = async () => {
    if (!importContent.trim()) return
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('bulk:importPreview', {
      content: importContent,
      format: 'csv'
    })
    if (res?.success) setPreview(res.preview)
    else toast.error(res?.error || 'Preview failed')
  }

  const handleRunImport = async () => {
    if (!preview) return
    setIsRunning(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('bulk:importRun', {
        job: { fieldMappings: preview.autoMappings || {}, format: 'csv' },
        content: importContent
      })
      if (res?.success) {
        toast.success(`Imported ${res.job?.processedRows ?? ''} rows`)
        setImportContent('')
        setPreview(null)
        await load()
      } else {
        toast.error(res?.error || 'Import failed')
      }
    } finally {
      setIsRunning(false)
    }
  }

  const handleRunExport = async () => {
    setIsRunning(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('bulk:exportRun', {
        job: { fields: selectedFields, format: exportFormat }
      })
      if (res?.success) {
        toast.success('Export complete — see History tab')
        await load()
        setTab('history')
      } else {
        toast.error(res?.error || 'Export failed')
      }
    } finally {
      setIsRunning(false)
    }
  }

  const toggleField = (f: string) => {
    setSelectedFields((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-arix-text-primary">Bulk Operations</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Import and export leads in bulk
            {stats && ` — ${stats.totalImports ?? 0} imports, ${stats.totalExports ?? 0} exports`}
          </p>
        </div>
      </div>

      <div className="px-6 border-b border-arix-border flex space-x-4">
        {(['import', 'export', 'history'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`py-3 text-sm font-medium border-b-2 capitalize ${
              tab === t
                ? 'border-arix-accent text-arix-accent'
                : 'border-transparent text-arix-text-secondary hover:text-arix-text-primary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {tab === 'import' && (
          <div className="space-y-3">
            <textarea
              value={importContent}
              onChange={(e) => setImportContent(e.target.value)}
              rows={8}
              placeholder="Paste CSV content, header row first..."
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex space-x-3">
              <button
                onClick={handlePreview}
                className="px-3 py-2 border border-arix-border rounded-md text-sm font-medium text-arix-text-primary bg-arix-surface"
              >
                Preview
              </button>
              {preview && (
                <button
                  onClick={handleRunImport}
                  disabled={isRunning}
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2 disabled:opacity-50"
                >
                  <ArrowUpTrayIcon className="h-4 w-4 mr-1" />
                  {isRunning ? 'Importing…' : `Import ${preview.rowCount ?? ''} rows`}
                </button>
              )}
            </div>
            {preview && (
              <div className="rounded-lg border border-arix-border bg-arix-surface p-3 text-xs text-arix-text-secondary">
                Detected columns: {(preview.headers || []).join(', ')}
              </div>
            )}
          </div>
        )}

        {tab === 'export' && (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-arix-text-primary mb-2">Fields to export</p>
              <div className="flex flex-wrap gap-2">
                {fields.map((f) => (
                  <button
                    key={f}
                    onClick={() => toggleField(f)}
                    className={`text-xs px-2 py-1 rounded border ${
                      selectedFields.includes(f)
                        ? 'bg-arix-accent text-arix-on-accent border-transparent'
                        : 'border-arix-border text-arix-text-secondary'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value)}
              className="block rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm"
            >
              {formats.map((f) => (
                <option key={f} value={f}>
                  {f.toUpperCase()}
                </option>
              ))}
            </select>
            <button
              onClick={handleRunExport}
              disabled={isRunning || selectedFields.length === 0}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2 disabled:opacity-50"
            >
              <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
              {isRunning ? 'Exporting…' : 'Run export'}
            </button>
          </div>
        )}

        {tab === 'history' &&
          (history.imports.length === 0 && history.exports.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <ClockIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 text-sm">No bulk operations yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {[...history.imports, ...history.exports]
                .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
                .map((job) => (
                  <div
                    key={job.id}
                    className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-medium text-arix-text-primary">
                        {job.type === 'export' ? 'Export' : 'Import'} — {job.format}
                      </p>
                      <p className="text-xs text-arix-text-secondary">
                        {job.processedRows ?? job.totalRows ?? 0} rows • {job.status}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          ))}
      </div>
    </div>
  )
}
