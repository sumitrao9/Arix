import React, { useState, useCallback } from 'react'

export interface AIActionHook {
  id: string
  label: string
  description: string
  icon?: React.ReactNode
  status: 'idle' | 'loading' | 'ready' | 'error'
  onExecute?: () => void | Promise<void>
}

interface AIReadyHooksProps {
  actions: AIActionHook[]
  onActionStatusChange?: (id: string, status: AIActionHook['status']) => void
}

export const AIReadyHooks: React.FC<AIReadyHooksProps> = ({ actions, onActionStatusChange }) => {
  const [selected, setSelected] = useState<string | null>(null)

  const handleExecute = useCallback(
    async (action: AIActionHook) => {
      onActionStatusChange?.(action.id, 'loading')
      setSelected(action.id)
      try {
        await action.onExecute?.()
        onActionStatusChange?.(action.id, 'ready')
      } catch {
        onActionStatusChange?.(action.id, 'error')
      } finally {
        setSelected(null)
      }
    },
    [onActionStatusChange]
  )

  const statusColor = (status: AIActionHook['status']) => {
    if (status === 'loading') return 'var(--arix-warning)'
    if (status === 'ready') return 'var(--arix-success)'
    if (status === 'error') return 'var(--arix-danger)'
    return 'var(--arix-text-secondary)'
  }

  return (
    <div className="arix-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            AI Actions
          </div>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
            Ready hooks — no AI implementation
          </div>
        </div>
        <span className="arix-badge arix-badge-info">hooks</span>
      </div>
      <div style={{ maxHeight: 300, overflowY: 'auto' }}>
        {actions.map((action) => (
          <div
            key={action.id}
            onClick={() => handleExecute(action)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 14px',
              cursor: 'pointer',
              borderBottom: '1px solid var(--arix-border)',
              transition: 'background 0.1s ease'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: 'var(--arix-bg-hover)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: statusColor(action.status)
              }}
            >
              {action.icon || '✦'}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                {action.label}
              </div>
              <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                {action.description}
              </div>
            </div>
            <span
              style={{
                fontSize: 9,
                padding: '2px 6px',
                borderRadius: 4,
                background: `${statusColor(action.status)}15`,
                color: statusColor(action.status),
                border: `1px solid ${statusColor(action.status)}30`
              }}
            >
              {action.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
