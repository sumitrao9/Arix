import React from 'react'

interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  actionVariant?: 'primary' | 'ghost'
  illustration?: React.ReactNode
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = 'primary',
  illustration
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 24px',
        textAlign: 'center',
        gap: 16
      }}
    >
      {illustration && <div style={{ opacity: 0.6, marginBottom: 8 }}>{illustration}</div>}
      {icon && (
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--arix-text-secondary)'
          }}
        >
          {icon}
        </div>
      )}
      <h3
        style={{
          margin: 0,
          fontSize: 15,
          fontWeight: 600,
          color: 'var(--arix-text-primary)'
        }}
      >
        {title}
      </h3>
      {description && (
        <p
          style={{
            margin: 0,
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            maxWidth: 320,
            lineHeight: 1.5
          }}
        >
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          style={{
            padding: '8px 18px',
            background: actionVariant === 'primary' ? 'var(--arix-accent)' : 'transparent',
            border: actionVariant === 'primary' ? 'none' : '1px solid var(--arix-border)',
            borderRadius: 8,
            color: actionVariant === 'primary' ? '#fff' : 'var(--arix-text-primary)',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 500,
            transition: 'all 0.15s ease'
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
