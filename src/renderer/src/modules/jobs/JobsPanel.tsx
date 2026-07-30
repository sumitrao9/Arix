import React, { useState, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'

export const JobsPanel: React.FC = () => {
  const [jobs, setJobs] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const loadJobs = async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const list = (await window.electron?.ipcRenderer.invoke('jobs:list')) || []
      setJobs(list)
    } catch (e) {
      console.error(e)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    loadJobs()
  }, [])

  const handleRetryJob = async (jobId: string) => {
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('jobs:retry', { jobId })
      alert('Job successfully queued for retry!')
      loadJobs()
    } catch (e: any) {
      console.error(e)
      alert('Failed to retry job: ' + e.message)
    }
  }

  return (
    <div
      style={{
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 16,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Background Job Queue</h2>
          <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            Track automated background pipelines, scraper cycles, and outreach deliveries
          </span>
        </div>
        <button
          onClick={loadJobs}
          disabled={isLoading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            background: 'var(--arix-bg-elevated)',
            border: '1px solid var(--arix-border)',
            color: 'var(--arix-text-primary)',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 500
          }}
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Refresh Queue
        </button>
      </div>

      <div
        style={{
          flex: 1,
          background: 'var(--arix-bg-surface)',
          borderRadius: 12,
          border: '1px solid var(--arix-border)',
          padding: 20,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            borderRadius: 8,
            border: '1px solid var(--arix-border)'
          }}
        >
          {jobs.length === 0 ? (
            <div
              style={{
                padding: 40,
                textAlign: 'center',
                color: 'var(--arix-text-secondary)',
                fontSize: 13
              }}
            >
              No background jobs currently in queue.
            </div>
          ) : (
            <table
              style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}
            >
              <thead>
                <tr
                  style={{
                    background: 'var(--arix-bg-elevated)',
                    borderBottom: '1px solid var(--arix-border)'
                  }}
                >
                  <th style={{ padding: 12 }}>Job Type</th>
                  <th style={{ padding: 12 }}>Payload</th>
                  <th style={{ padding: 12 }}>Attempts</th>
                  <th style={{ padding: 12 }}>Status</th>
                  <th style={{ padding: 12 }}>Last Error</th>
                  <th style={{ padding: 12, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} style={{ borderBottom: '1px solid var(--arix-border)' }}>
                    <td style={{ padding: 12, fontWeight: 500 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'rgba(255,255,255,0.08)',
                          color: 'var(--arix-text-secondary)'
                        }}
                      >
                        {job.type.toUpperCase()}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: 12,
                        fontFamily: 'Consolas, monospace',
                        fontSize: 11,
                        maxWidth: 200,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {job.payload}
                    </td>
                    <td style={{ padding: 12 }}>
                      {job.attempts} / {job.maxAttempts}
                    </td>
                    <td style={{ padding: 12 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 500,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background:
                            job.status === 'completed'
                              ? 'rgba(34,197,94,0.1)'
                              : job.status === 'failed'
                                ? 'rgba(239,68,68,0.1)'
                                : 'rgba(245,158,11,0.1)',
                          color:
                            job.status === 'completed'
                              ? '#22c55e'
                              : job.status === 'failed'
                                ? '#ef4444'
                                : '#f59e0b'
                        }}
                      >
                        {job.status.toUpperCase()}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: 12,
                        color: 'var(--arix-text-secondary)',
                        maxWidth: 220,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {job.lastError || '-'}
                    </td>
                    <td style={{ padding: 12, textAlign: 'right' }}>
                      {job.status === 'failed' && (
                        <button
                          onClick={() => handleRetryJob(job.id)}
                          style={{
                            padding: '4px 8px',
                            background: 'var(--arix-accent)',
                            border: 'none',
                            color: '#fff',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontSize: 11,
                            fontWeight: 500
                          }}
                        >
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
