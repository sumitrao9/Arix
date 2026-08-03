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
        padding: '60px 24px',
        textAlign: 'center',
        background: 'rgba(255,255,255,0.01)',
        border: '1px dashed rgba(255,255,255,0.06)',
        borderRadius: 12,
        margin: '20px auto',
        maxWidth: 480
      }}
    >
      {illustration && <div style={{ opacity: 0.6, marginBottom: 8 }}>{illustration}</div>}
      {icon && <div style={{ fontSize: 32, marginBottom: 16, opacity: 0.6 }}>{icon}</div>}
      <h3
        style={{
          margin: '0 0 8px 0',
          fontSize: 15,
          fontWeight: 600,
          color: '#fff'
        }}
      >
        {title}
      </h3>
      {description && (
        <p
          style={{
            margin: '0 0 20px 0',
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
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
            color: actionVariant === 'primary' ? '#fff' : 'var(--arix-text-primary)',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 600,
            transition: 'background 0.2s'
          }}
          onMouseOver={(e) => (e.currentTarget.style.filter = 'brightness(1.15)')}
          onMouseOut={(e) => (e.currentTarget.style.filter = 'brightness(1)')}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
