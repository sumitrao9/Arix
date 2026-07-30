import React, { useState, useEffect, useCallback, useRef } from 'react'
import { X, GripVertical, Play, CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react'
import { TerminalView } from '../TerminalView'

type JobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'retrying'

interface Job {
  readonly id: string
  readonly type: string
  status: JobStatus
  progress: number
  message: string
  readonly timestamp: Date
}

const PANEL_MIN_HEIGHT = 120
const PANEL_MAX_HEIGHT = 400

interface BottomActivityPanelProps {
  activeModule: string
  onClose: () => void
  onResize: (height: number) => void
}

const STATUS_CONFIG: Record<
  JobStatus,
  {
    icon: React.ReactNode
    hexColor: string
  }
> = {
  running: { icon: <Loader2 size={14} className="animate-spin" />, hexColor: '#f59e0b' },
  completed: { icon: <CheckCircle size={14} />, hexColor: '#22c55e' },
  failed: { icon: <XCircle size={14} />, hexColor: '#ef4444' },
  retrying: { icon: <AlertCircle size={14} />, hexColor: '#f59e0b' },
  queued: { icon: <Play size={14} />, hexColor: '#8b5cf6' }
}

export const BottomActivityPanel: React.FC<BottomActivityPanelProps> = ({ onClose, onResize }) => {
  const [activeTab, setActiveTab] = useState<
    'problems' | 'output' | 'terminal' | 'debug' | 'activity'
  >('activity')
  const [jobs, setJobs] = useState<Job[]>([])
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true

    // Load initial jobs
    const loadJobs = async () => {
      try {
        // @ts-ignore
        const dbJobs = (await window.electron?.ipcRenderer.invoke('jobs:list')) || []
        if (isMountedRef.current) {
          setJobs(
            dbJobs.map((j: any) => ({
              id: j.id,
              type: j.type,
              status: j.status as JobStatus,
              progress: j.status === 'completed' ? 100 : 0,
              message: j.lastError ? `Failed: ${j.lastError}` : `Job enqueued`,
              timestamp: new Date(j.createdAt || Date.now())
            }))
          )
        }
      } catch (e) {
        console.error(e)
      }
    }
    loadJobs()

    return () => {
      isMountedRef.current = false
    }
  }, [])

  const formatTimeAgo = useCallback((date: Date): string => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
    if (seconds < 60) return `${seconds}s ago`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    return `${hours}h ago`
  }, [])

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      const startY = e.clientY
      const panelElement = e.currentTarget.parentElement
      if (!panelElement) return
      const startHeight = parseInt(getComputedStyle(panelElement).height, 10)

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!isMountedRef.current) return
        const deltaY = moveEvent.clientY - startY
        const newHeight = startHeight - deltaY
        const clampedHeight = Math.max(PANEL_MIN_HEIGHT, Math.min(PANEL_MAX_HEIGHT, newHeight))
        onResize(clampedHeight)
      }

      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }

      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    },
    [onResize]
  )

  const runningJobsCount = jobs.filter(
    (job) => job.status === 'running' || job.status === 'queued'
  ).length

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        color: 'var(--arix-text-primary)'
      }}
    >
      {/* Resize handle */}
      <div
        style={{
          width: '100%',
          height: 18,
          cursor: 'ns-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent'
        }}
        onMouseDown={handleMouseDown}
      >
        <GripVertical size={14} style={{ transform: 'rotate(90deg)', opacity: 0.3 }} />
      </div>

      {/* Tabs Header bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0 16px',
          borderBottom: '1px solid var(--arix-border)',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', gap: 16 }}>
          {[
            { id: 'problems', label: 'Problems' },
            { id: 'output', label: 'Output' },
            { id: 'terminal', label: 'Terminal' },
            { id: 'debug', label: 'Debug Console' },
            { id: 'activity', label: `Activity (${runningJobsCount})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                padding: '10px 4px',
                background: 'transparent',
                border: 'none',
                color: activeTab === tab.id ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
                borderBottom:
                  activeTab === tab.id ? '2px solid var(--arix-accent)' : '2px solid transparent',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: activeTab === tab.id ? 600 : 400,
                outline: 'none',
                transition: 'all 0.2s'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            padding: 4,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Tabs Content client space */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
        {activeTab === 'problems' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--arix-text-secondary)',
              fontSize: 12
            }}
          >
            <CheckCircle size={14} color="#22c55e" />
            <span>No problems have been detected in the workspace.</span>
          </div>
        )}

        {activeTab === 'output' && (
          <pre
            style={{
              margin: 0,
              fontFamily: 'Consolas, monospace',
              fontSize: 11,
              color: 'var(--arix-text-secondary)'
            }}
          >
            [info] Arix Build System standby. Ready to bundle plugins.
          </pre>
        )}

        {activeTab === 'terminal' && (
          <div style={{ height: '100%', minHeight: 120 }}>
            <TerminalView />
          </div>
        )}

        {activeTab === 'debug' && (
          <pre
            style={{
              margin: 0,
              fontFamily: 'Consolas, monospace',
              fontSize: 11,
              color: 'var(--arix-text-secondary)'
            }}
          >
            Debug Console standby. Use console.log() in main process to output logs here.
          </pre>
        )}

        {activeTab === 'activity' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {jobs.length === 0 ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '24px 0',
                  color: 'var(--arix-text-secondary)',
                  gap: 8
                }}
              >
                <AlertCircle size={20} style={{ opacity: 0.6 }} />
                <span style={{ fontSize: 12 }}>No background jobs running currently.</span>
              </div>
            ) : (
              jobs.map((job) => (
                <div
                  key={job.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 14px',
                    background: 'var(--arix-bg-surface)',
                    borderRadius: 8,
                    border: '1px solid var(--arix-border)'
                  }}
                >
                  <div style={{ color: STATUS_CONFIG[job.status]?.hexColor || '#8b5cf6' }}>
                    {STATUS_CONFIG[job.status]?.icon || <Play size={14} />}
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ fontWeight: 600 }}>{job.type.toUpperCase()}</span>
                      <span style={{ color: 'var(--arix-text-secondary)' }}>
                        {formatTimeAgo(job.timestamp)}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                      {job.message}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
