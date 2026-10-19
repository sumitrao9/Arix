import React from 'react'

interface SkeletonProps {
  width?: string | number
  height?: string | number
  style?: React.CSSProperties
  className?: string
}

export const SkeletonRow: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  style,
  className
}) => {
  return (
    <div
      className={`arix-skeleton ${className || ''}`}
      style={{
        width,
        height,
        borderRadius: 'var(--arix-radius-sm)',
        marginBottom: 8,
        ...style
      }}
    />
  )
}

export const SkeletonCard: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 120,
  style,
  className
}) => {
  return (
    <div
      className={`arix-inner-border ${className || ''}`}
      style={{
        width,
        height,
        borderRadius: 'var(--arix-radius)',
        padding: 16,
        background: 'var(--arix-surface-solid)',
        border: '1px solid var(--arix-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        ...style
      }}
    >
      <SkeletonRow width="40%" height={20} />
      <SkeletonRow width="80%" height={14} />
      <SkeletonRow width="60%" height={14} />
    </div>
  )
}

export const SkeletonRows: React.FC<{ count?: number; height?: number; stagger?: boolean }> = ({
  count = 5,
  height = 16,
  stagger = false
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={stagger ? 'arix-stagger' : ''}
          style={stagger ? { animationDelay: `${i * 60}ms` } : undefined}
        >
          <SkeletonRow height={height} width={i % 2 === 0 ? '90%' : '100%'} />
        </div>
      ))}
    </div>
  )
}
