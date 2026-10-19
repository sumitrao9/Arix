import React, { useState, useEffect, useCallback } from 'react'
import { ShieldCheckIcon, PlayIcon, DocumentDuplicateIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Tab = 'report' | 'consent' | 'requests'

const GRADE_COLORS: Record<string, string> = {
  A: 'text-green-500',
  B: 'text-blue-500',
  C: 'text-yellow-500',
  D: 'text-orange-500',
  F: 'text-red-500'
}

export const CompliancePanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('report')
  const [report, setReport] = useState<any>(null)
  const [records, setRecords] = useState<any[]>([])
  const [requests, setRequests] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRunning, setIsRunning] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [reportRes, recordsRes, requestsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('compliance:runCheck', { framework: 'GDPR' }),
        window.electron?.ipcRenderer.invoke('compliance:getConsentRecords'),
        window.electron?.ipcRenderer.invoke('compliance:getDSRs', {})
      ])
      if (reportRes?.success) setReport(reportRes.report)
      if (recordsRes?.success) setRecords(recordsRes.records || [])
      if (requestsRes?.success) setRequests(requestsRes.requests || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleRerun = async () => {
    setIsRunning(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('compliance:runCheck', {
        framework: 'GDPR'
      })
      if (res?.success) {
        setReport(res.report)
        toast.success(`Score: ${res.report.score}/100 (${res.report.grade})`)
      }
    } finally {
      setIsRunning(false)
    }
  }

  const handleProcessDSR = async (requestId: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('compliance:processDSR', { requestId })
    if (res?.success) {
      toast.success('Request processed')
      await load()
    }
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
          <h1 className="text-xl font-semibold text-arix-text-primary flex items-center">
            <ShieldCheckIcon className="h-5 w-5 mr-2" /> Compliance & Consent
          </h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            GDPR consent tracking and data subject requests
          </p>
        </div>
        <button
          onClick={handleRerun}
          disabled={isRunning}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2 disabled:opacity-50"
        >
          <PlayIcon className="h-4 w-4 mr-1" /> {isRunning ? 'Running…' : 'Re-run check'}
        </button>
      </div>

      <div className="px-6 border-b border-arix-border flex space-x-4">
        <button
          onClick={() => setTab('report')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'report'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Report
        </button>
        <button
          onClick={() => setTab('consent')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'consent'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Consent Records ({records.length})
        </button>
        <button
          onClick={() => setTab('requests')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'requests'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Data Requests ({requests.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {tab === 'report' && report && (
          <>
            <div className="flex items-center space-x-6">
              <div className={`text-4xl font-bold ${GRADE_COLORS[report.grade]}`}>
                {report.grade}
              </div>
              <div>
                <p className="text-sm text-arix-text-primary">Score: {report.score}/100</p>
                <p className="text-xs text-arix-text-secondary">
                  {report.passedChecks}/{report.totalChecks} checks passed
                </p>
              </div>
            </div>
            {report.recommendations?.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide">
                  Recommendations
                </p>
                {report.recommendations.map((r: string, i: number) => (
                  <p key={i} className="text-sm text-arix-text-secondary">
                    • {r}
                  </p>
                ))}
              </div>
            )}
            <div className="space-y-2">
              {report.checks?.map((c: any, i: number) => (
                <div
                  key={i}
                  className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
                >
                  <span className="text-sm text-arix-text-primary">{c.name}</span>
                  <span
                    className={
                      c.status === 'pass'
                        ? 'text-green-500 text-xs'
                        : c.status === 'warning'
                          ? 'text-yellow-500 text-xs'
                          : 'text-red-500 text-xs'
                    }
                  >
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'consent' &&
          (records.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <DocumentDuplicateIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 text-sm">No consent records yet.</p>
            </div>
          ) : (
            records.map((r) => (
              <div
                key={r.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm text-arix-text-primary">{r.email || r.leadId}</p>
                  <p className="text-xs text-arix-text-secondary">{r.consentType}</p>
                </div>
                <span
                  className={
                    r.status === 'granted' ? 'text-green-500 text-xs' : 'text-red-500 text-xs'
                  }
                >
                  {r.status}
                </span>
              </div>
            ))
          ))}

        {tab === 'requests' &&
          (requests.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <ShieldCheckIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 text-sm">No data subject requests.</p>
            </div>
          ) : (
            requests.map((r) => (
              <div
                key={r.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm text-arix-text-primary capitalize">{r.requestType}</p>
                  <p className="text-xs text-arix-text-secondary">
                    {r.leadId} • {r.status}
                  </p>
                </div>
                {r.status === 'pending' && (
                  <button
                    onClick={() => handleProcessDSR(r.id)}
                    className="text-xs px-2 py-1 rounded bg-arix-accent text-arix-on-accent"
                  >
                    Process
                  </button>
                )}
              </div>
            ))
          ))}
      </div>
    </div>
  )
}
