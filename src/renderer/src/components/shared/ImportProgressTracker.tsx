import React, { useState, useEffect } from 'react'
import { Upload, CheckCircle2, XCircle, Loader2 } from 'lucide-react'

interface ImportJob {
  id: string
  filename: string
  progress: number
  status: 'queued' | 'processing' | 'completed' | 'failed'
  total: number
  imported: number
  skipped: number
  error?: string
}

const STORAGE_KEY = 'arix-import-jobs'

export const ImportProgressTracker: React.FC = () => {
  const [jobs, setJobs] = useState<ImportJob[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setJobs(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  const persist = (next: ImportJob[]) => {
    setJobs(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const simulateImport = () => {
    const job: ImportJob = {
      id: `import-${Date.now()}`,
      filename: `leads_${Date.now()}.csv`,
      progress: 0,
      status: 'queued',
      total: 100,
      imported: 0,
      skipped: 0
    }
    persist([job, ...jobs])

    let progress = 0
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 15) + 5
      if (progress >= 100) {
        progress = 100
        clearInterval(interval)
        persist(
          jobs.map((j) =>
            j.id === job.id
              ? {
                  ...j,
                  progress: 100,
                  status: 'completed',
                  imported: 95,
                  skipped: 5
                }
              : j
          )
        )
      } else {
        setJobs((prev) =>
          prev.map((j) =>
            j.id === job.id
              ? {
                  ...j,
                  progress,
                  status: 'processing',
                  imported: Math.floor(progress * 0.95),
                  skipped: Math.floor(progress * 0.05)
                }
              : j
          )
        )
      }
    }, 300)
  }

  const removeJob = (id: string) => {
    persist(jobs.filter((j) => j.id !== id))
  }

  const statusIcon = (status: ImportJob['status']) => {
    switch (status) {
      case 'queued':
        return <Loader2 size={14} className="animate-spin" />
      case 'processing':
        return <Loader2 size={14} className="animate-spin" />
      case 'completed':
        return <CheckCircle2 size={14} color="#22c55e" />
      case 'failed':
        return <XCircle size={14} color="#ef4444" />
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Upload size={14} /> Import Progress
        </span>
        <button
          onClick={simulateImport}
          style={{
            padding: '4px 10px',
            background: 'var(--arix-accent)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 10,
            fontWeight: 600
          }}
        >
          Simulate Import
        </button>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        {jobs.length === 0 && (
          <div
            style={{
              padding: 16,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            <Upload size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
            <p>No import jobs yet. Start an import to track progress.</p>
          </div>
        )}
        {jobs.map((job) => (
          <div
            key={job.id}
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--arix-text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                {statusIcon(job.status)}
                {job.filename}
              </div>
              <button
                onClick={() => removeJob(job.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  padding: 2
                }}
              >
                <XCircle size={12} />
              </button>
            </div>
            <div
              style={{
                height: 4,
                background: 'rgba(255,255,255,0.08)',
                borderRadius: 2,
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${job.progress}%`,
                  background: job.status === 'failed' ? '#ef4444' : 'var(--arix-accent)',
                  borderRadius: 2,
                  transition: 'width 0.3s ease'
                }}
              />
            </div>
            <div
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                display: 'flex',
                justifyContent: 'space-between'
              }}
            >
              <span>
                {job.imported} imported / {job.skipped} skipped
              </span>
              <span>{job.progress}%</span>
            </div>
            {job.error && (
              <div
                style={{
                  fontSize: 10,
                  color: '#ef4444'
                }}
              >
                {job.error}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
