import React from 'react'

interface PanelSectionProps {
  title?: string
  icon?: React.ReactNode
  children?: React.ReactNode
  marginBottom?: boolean
  style?: React.CSSProperties
}

export const PanelSection: React.FC<PanelSectionProps> = ({
  title,
  icon,
  children,
  marginBottom = true,
  style
}) => (
  <div
    style={{
      background: 'var(--arix-bg-surface)',
      borderRadius: 'var(--arix-radius)',
      padding: 14,
      border: '1px solid var(--arix-border)',
      transition: 'border-color 0.2s ease, background 0.2s ease',
      marginBottom: marginBottom ? 16 : 0,
      ...style
    }}
    onMouseOver={(e) => {
      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
      e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
    }}
    onMouseOut={(e) => {
      e.currentTarget.style.borderColor = 'var(--arix-border)'
      e.currentTarget.style.background = 'var(--arix-bg-surface)'
    }}
  >
    {title && (
      <h4
        style={{
          margin: '0 0 8px 0',
          fontSize: 12,
          color: 'var(--arix-text-secondary)',
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        {icon}
        {title}
      </h4>
    )}
    {children}
  </div>
)
