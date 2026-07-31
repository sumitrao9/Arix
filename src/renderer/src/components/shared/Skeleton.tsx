import React from 'react'

interface SkeletonProps {
  width?: string | number
  height?: string | number
  style?: React.CSSProperties
}

export const SkeletonRow: React.FC<SkeletonProps> = ({ width = '100%', height = 16, style }) => {
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 4,
        marginBottom: 8,
        background:
          'linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 75%)',
        backgroundSize: '200% 100%',
        animation: 'arix-shimmer 1.5s infinite',
        ...style
      }}
    />
  )
}

export const SkeletonCard: React.FC<SkeletonProps> = ({ width = '100%', height = 120, style }) => {
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 12,
        padding: 16,
        background: 'rgba(255,255,255,0.02)',
        border: '1px solid rgba(255,255,255,0.05)',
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

export const SkeletonRows: React.FC<{ count?: number; height?: number }> = ({
  count = 5,
  height = 16
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonRow key={i} height={height} width={i % 2 === 0 ? '90%' : '100%'} />
      ))}
    </div>
  )
}
