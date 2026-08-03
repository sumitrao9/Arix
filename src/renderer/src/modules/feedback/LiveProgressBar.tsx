import React, { useState, useEffect, useRef } from 'react'

interface LiveProgressBarProps {
  value?: number
  max?: number
  min?: number
  label?: string
  showValue?: boolean
  animated?: boolean
  color?: string
  height?: number
  striped?: boolean
  indeterminate?: boolean
  onComplete?: () => void
}

export const LiveProgressBar: React.FC<LiveProgressBarProps> = ({
  value = 0,
  max = 100,
  min = 0,
  label,
  showValue = true,
  animated = true,
  color = 'var(--arix-accent)',
  height = 6,
  striped = false,
  indeterminate = false,
  onComplete
}) => {
  const [displayValue, setDisplayValue] = useState(value)
  const rafRef = useRef<number>(0)

  useEffect(() => {
    if (indeterminate) return
    const start = displayValue
    const target = value
    const duration = animated ? 400 : 0
    const startTime = Date.now()

    const animate = () => {
      const elapsed = Date.now() - startTime
      const t = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const current = start + (target - start) * eased
      setDisplayValue(current)
      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate)
      } else if (target >= max && onComplete) {
        onComplete()
      }
    }

    if (duration > 0) {
      rafRef.current = requestAnimationFrame(animate)
    } else {
      setDisplayValue(target)
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [value, max, animated, onComplete])

  const percentage = indeterminate
    ? 0
    : Math.min(100, Math.max(0, ((displayValue - min) / (max - min)) * 100))

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
      {(label || showValue) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          {label && (
            <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}>
              {label}
            </span>
          )}
          {showValue && !indeterminate && (
            <span style={{ fontSize: 11, color: 'var(--arix-text-primary)', fontWeight: 600 }}>
              {Math.round(percentage)}%
            </span>
          )}
        </div>
      )}
      <div
        style={{
          height,
          background: 'rgba(255,255,255,0.08)',
          borderRadius: Math.max(1, height / 2),
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {indeterminate ? (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '30%',
              height: '100%',
              background: color,
              borderRadius: Math.max(1, height / 2),
              animation: 'arix-progress-indeterminate 1.5s ease-in-out infinite'
            }}
          />
        ) : (
          <div
            style={{
              height: '100%',
              width: `${percentage}%`,
              background: color,
              borderRadius: Math.max(1, height / 2),
              transition: animated ? 'width 0.4s cubic-bezier(0.4,0,0.2,1)' : 'none',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {striped && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage:
                    'linear-gradient(45deg,rgba(255,255,255,0.15) 25%,transparent 25%,transparent 50%,rgba(255,255,255,0.15) 50%,rgba(255,255,255,0.15) 75%,transparent 75%,transparent)',
                  backgroundSize: `${height * 2}px ${height * 2}px`,
                  animation: 'arix-stripes 1s linear infinite'
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
