import React, { useState } from 'react'
import { AlertTriangle, Check, X } from 'lucide-react'

interface ActionConfirmationProps {
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'warning' | 'info'
  onConfirm: () => void
  onCancel: () => void
}

export const ActionConfirmation: React.FC<ActionConfirmationProps> = ({
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'warning',
  onConfirm,
  onCancel
}) => {
  const [show, setShow] = useState(true)

  if (!show) return null

  const colors = {
    danger: {
      bg: 'rgba(239,68,68,0.1)',
      border: 'rgba(239,68,68,0.3)',
      icon: 'var(--arix-danger)',
      confirm: 'var(--arix-danger)'
    },
    warning: {
      bg: 'rgba(245,158,11,0.1)',
      border: 'rgba(245,158,11,0.3)',
      icon: 'var(--arix-warning)',
      confirm: 'var(--arix-warning)'
    },
    info: {
      bg: 'rgba(10,132,255,0.1)',
      border: 'rgba(10,132,255,0.3)',
      icon: '#0a84ff',
      confirm: '#0a84ff'
    }
  }

  const c = colors[variant]

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setShow(false)
          onCancel()
        }
      }}
    >
      <div
        style={{
          background: 'var(--arix-bg-surface)',
          border: `1px solid ${c.border}`,
          borderRadius: 12,
          padding: 20,
          width: 340,
          boxShadow: '0 16px 64px rgba(0,0,0,0.6)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <AlertTriangle size={18} color={c.icon} />
          <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#fff' }}>
            {variant === 'danger' ? 'Delete' : variant === 'warning' ? 'Confirm' : 'Info'}
          </h4>
        </div>
        <p
          style={{
            margin: '0 0 16px 0',
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            lineHeight: 1.5
          }}
        >
          {message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            onClick={() => {
              setShow(false)
              onCancel()
            }}
            style={{
              padding: '6px 12px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              fontSize: 11
            }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={() => {
              setShow(false)
              onConfirm()
            }}
            style={{
              padding: '6px 12px',
              background: c.confirm,
              border: 'none',
              borderRadius: 6,
              color: '#fff',
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 600
            }}
          >
            <Check size={12} style={{ display: 'inline', marginRight: 4 }} />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
