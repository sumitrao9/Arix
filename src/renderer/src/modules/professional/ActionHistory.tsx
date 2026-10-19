import React, { useState } from 'react'

interface HistoryEntry {
  id: string
  action: string
  timestamp: Date
  module: string
  reversible: boolean
}

export const ActionHistory: React.FC = () => {
  const [history, setHistory] = useState<HistoryEntry[]>([
    {
      id: '1',
      action: 'Sent email to John Doe',
      timestamp: new Date(Date.now() - 300000),
      module: 'Email',
      reversible: true
    },
    {
      id: '2',
      action: 'Updated lead status',
      timestamp: new Date(Date.now() - 600000),
      module: 'CRM',
      reversible: true
    },
    {
      id: '3',
      action: 'Created workflow rule',
      timestamp: new Date(Date.now() - 900000),
      module: 'Automation',
      reversible: true
    },
    {
      id: '4',
      action: 'Deleted 3 leads',
      timestamp: new Date(Date.now() - 1200000),
      module: 'CRM',
      reversible: false
    }
  ])

  const undo = (id: string) => {
    setHistory((h) => h.filter((e) => e.id !== id))
  }

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--arix-text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}
        >
          Action History
        </div>
        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          {history.length} actions
        </span>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          maxHeight: 300,
          overflowY: 'auto'
        }}
      >
        {history.map((entry) => (
          <div
            key={entry.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 0',
              borderBottom: '1px solid rgba(255,255,255,0.04)'
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: entry.reversible ? 'var(--arix-success)' : '#a09cbb',
                flexShrink: 0
              }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--arix-text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {entry.action}
              </div>
              <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                {entry.module} · {entry.timestamp.toLocaleTimeString()}
              </div>
            </div>
            {entry.reversible && (
              <button
                className="arix-btn arix-btn-sm arix-btn-ghost"
                onClick={() => undo(entry.id)}
                style={{ padding: '2px 6px', fontSize: 10 }}
              >
                Undo
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
