import React, { useState } from 'react'
import { ChevronDown, ChevronUp, Activity, Clock, Check, X, AlertTriangle } from 'lucide-react'

interface BackgroundTask {
  id: string
  name: string
  status: 'running' | 'completed' | 'failed' | 'queued'
  progress?: number
  details?: string
  startedAt?: string
}

interface BackgroundTaskTrayProps {
  tasks?: BackgroundTask[]
  expanded?: boolean
  onToggle?: () => void
  onCancel?: (taskId: string) => void
  onRetry?: (taskId: string) => void
  maxHeight?: number
}

export const BackgroundTaskTray: React.FC<BackgroundTaskTrayProps> = ({
  tasks = [],
  expanded = false,
  onToggle,
  onCancel,
  onRetry,
  maxHeight = 300
}) => {
  const [isExpanded, setIsExpanded] = useState(expanded)
  const activeCount = tasks.filter((t) => t.status === 'running' || t.status === 'queued').length
  const completedCount = tasks.filter((t) => t.status === 'completed').length
  const failedCount = tasks.filter((t) => t.status === 'failed').length

  const toggle = () => {
    const next = !isExpanded
    setIsExpanded(next)
    onToggle?.()
  }

  const statusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return (
          <Activity
            size={12}
            color="var(--arix-accent)"
            style={{ animation: 'arix-spin 0.8s linear infinite' }}
          />
        )
      case 'completed':
        return <Check size={12} color="var(--arix-success)" />
      case 'failed':
        return <AlertTriangle size={12} color="var(--arix-danger)" />
      case 'queued':
        return <Clock size={12} color="var(--arix-text-secondary)" />
      default:
        return null
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 16,
        left: 16,
        zIndex: 9999,
        width: 320,
        maxWidth: 'calc(100vw - 32px)'
      }}
    >
      <button
        onClick={toggle}
        style={{
          width: '100%',
          padding: '8px 12px',
          background: 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          borderRadius: 10,
          color: 'var(--arix-text-primary)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
          fontWeight: 500,
          backdropFilter: 'blur(12px)',
          boxShadow: 'var(--arix-shadow-md)',
          transition: 'all 0.2s ease'
        }}
      >
        <Activity size={14} />
        Background Tasks
        {activeCount > 0 && (
          <span
            style={{
              marginLeft: 'auto',
              background: 'var(--arix-accent)',
              color: '#fff',
              fontSize: 10,
              fontWeight: 600,
              padding: '1px 6px',
              borderRadius: 10
            }}
          >
            {activeCount}
          </span>
        )}
        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {isExpanded && (
        <div
          style={{
            background: 'var(--arix-bg-elevated)',
            border: '1px solid var(--arix-border)',
            borderRadius: 10,
            marginTop: 4,
            maxHeight,
            overflowY: 'auto',
            boxShadow: 'var(--arix-shadow-lg)',
            backdropFilter: 'blur(12px)'
          }}
        >
          {tasks.length === 0 ? (
            <div
              style={{
                padding: '16px 12px',
                textAlign: 'center',
                fontSize: 11,
                color: 'var(--arix-text-secondary)'
              }}
            >
              No background tasks
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: 8 }}>
              {tasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.02)',
                    transition: 'background 0.15s ease'
                  }}
                >
                  {statusIcon(task.status)}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--arix-text-primary)',
                        fontWeight: 500,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {task.name}
                    </div>
                    {task.details && (
                      <div
                        style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                      >
                        {task.details}
                      </div>
                    )}
                    {task.progress !== undefined && task.status === 'running' && (
                      <div
                        style={{
                          height: 3,
                          background: 'rgba(255,255,255,0.08)',
                          borderRadius: 2,
                          marginTop: 4,
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${task.progress}%`,
                            background: 'var(--arix-accent)',
                            borderRadius: 2,
                            transition: 'width 0.3s ease'
                          }}
                        />
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    {task.status === 'running' && onCancel && (
                      <button
                        onClick={() => onCancel(task.id)}
                        style={{
                          padding: '2px 6px',
                          background: 'rgba(239,68,68,0.1)',
                          border: '1px solid rgba(239,68,68,0.2)',
                          borderRadius: 4,
                          color: 'var(--arix-danger)',
                          cursor: 'pointer',
                          fontSize: 10
                        }}
                      >
                        <X size={10} />
                      </button>
                    )}
                    {task.status === 'failed' && onRetry && (
                      <button
                        onClick={() => onRetry(task.id)}
                        style={{
                          padding: '2px 6px',
                          background: 'rgba(245,158,11,0.1)',
                          border: '1px solid rgba(245,158,11,0.2)',
                          borderRadius: 4,
                          color: 'var(--arix-warning)',
                          cursor: 'pointer',
                          fontSize: 10
                        }}
                      >
                        Retry
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(completedCount > 0 || failedCount > 0) && (
            <div
              style={{
                display: 'flex',
                gap: 12,
                padding: '8px 12px',
                borderTop: '1px solid var(--arix-border)',
                fontSize: 10,
                color: 'var(--arix-text-secondary)'
              }}
            >
              {completedCount > 0 && (
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    color: 'var(--arix-success)'
                  }}
                >
                  <Check size={10} /> {completedCount} done
                </span>
              )}
              {failedCount > 0 && (
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    color: 'var(--arix-danger)'
                  }}
                >
                  <AlertTriangle size={10} /> {failedCount} failed
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
