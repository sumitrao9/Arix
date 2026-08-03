import React from 'react'
import { X, AlertCircle } from 'lucide-react'

interface ProgressOverlayProps {
  visible: boolean
  title?: string
  message?: string
  progress?: number
  indeterminate?: boolean
  onCancel?: () => void
  cancelLabel?: string
  showCancel?: boolean
  spinner?: boolean
}

export const ProgressOverlay: React.FC<ProgressOverlayProps> = ({
  visible,
  title = 'Processing...',
  message,
  progress = 0,
  indeterminate = false,
  onCancel,
  cancelLabel = 'Cancel',
  showCancel = true,
  spinner = true
}) => {
  if (!visible) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(8px)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <div
        style={{
          background: 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          borderRadius: 16,
          padding: 32,
          width: 380,
          maxWidth: '90vw',
          boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16
        }}
      >
        {spinner && (
          <div
            style={{
              width: 48,
              height: 48,
              border: '3px solid var(--arix-border)',
              borderTopColor: 'var(--arix-accent)',
              borderRadius: '50%',
              animation: 'arix-spin 0.8s linear infinite'
            }}
          />
        )}
        <h3
          style={{
            margin: 0,
            fontSize: 15,
            fontWeight: 600,
            color: '#fff',
            textAlign: 'center'
          }}
        >
          {title}
        </h3>
        {message && (
          <p
            style={{
              margin: 0,
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              textAlign: 'center',
              lineHeight: 1.5
            }}
          >
            {message}
          </p>
        )}
        {!indeterminate && progress >= 0 && (
          <div
            style={{
              width: '100%',
              height: 6,
              background: 'rgba(255,255,255,0.08)',
              borderRadius: 3,
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.min(100, Math.max(0, progress))}%`,
                background: 'var(--arix-accent)',
                borderRadius: 3,
                transition: 'width 0.3s ease'
              }}
            />
          </div>
        )}
        {indeterminate && (
          <div
            style={{
              width: '100%',
              height: 6,
              background: 'rgba(255,255,255,0.08)',
              borderRadius: 3,
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                height: '100%',
                width: '30%',
                background: 'var(--arix-accent)',
                borderRadius: 3,
                animation: 'arix-progress-indeterminate 1.5s ease-in-out infinite'
              }}
            />
          </div>
        )}
        {showCancel && onCancel && (
          <button
            onClick={onCancel}
            style={{
              padding: '8px 20px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease'
            }}
          >
            <AlertCircle size={12} />
            {cancelLabel}
          </button>
        )}
      </div>
    </div>
  )
}
