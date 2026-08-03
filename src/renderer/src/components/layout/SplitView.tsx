import React, { useState, useCallback } from 'react'

interface SplitViewProps {
  primary: React.ReactNode
  secondary: React.ReactNode
  direction?: 'horizontal' | 'vertical'
  defaultRatio?: number
  minSize?: number
  maxSize?: number
}

export const SplitView: React.FC<SplitViewProps> = ({
  primary,
  secondary,
  direction = 'horizontal',
  defaultRatio = 0.5,
  minSize = 200,
  maxSize = 800
}) => {
  const [ratio, setRatio] = useState(() => {
    try {
      const saved = localStorage.getItem(`arix-splitview-${direction}`)
      return saved ? Number(saved) : defaultRatio
    } catch {
      return defaultRatio
    }
  })
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  const handleMouseDown = useCallback(() => {
    setIsDragging(true)
  }, [])

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      let newRatio
      if (direction === 'horizontal') {
        newRatio = (e.clientX - rect.left) / rect.width
      } else {
        newRatio = (e.clientY - rect.top) / rect.height
      }
      newRatio = Math.max(0.15, Math.min(0.85, newRatio))
      setRatio(newRatio)
      localStorage.setItem(`arix-splitview-${direction}`, String(newRatio))
    },
    [isDragging, direction]
  )

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  React.useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  const primarySize = direction === 'horizontal' ? `${ratio * 100}%` : `${ratio * 100}%`
  const secondarySize =
    direction === 'horizontal' ? `${(1 - ratio) * 100}%` : `${(1 - ratio) * 100}%`

  return (
    <div
      ref={containerRef}
      className="arix-splitview"
      style={{
        display: 'flex',
        flexDirection: direction === 'horizontal' ? 'row' : 'column',
        flex: 1,
        overflow: 'hidden',
        minWidth: 0,
        minHeight: 0,
        position: 'relative'
      }}
    >
      <div
        style={{
          flex: `0 0 ${primarySize}`,
          minWidth: direction === 'horizontal' ? `${minSize}px` : undefined,
          minHeight: direction === 'vertical' ? `${minSize}px` : undefined,
          maxWidth: direction === 'horizontal' ? `${maxSize}px` : undefined,
          maxHeight: direction === 'vertical' ? `${maxSize}px` : undefined,
          overflow: 'auto',
          position: 'relative'
        }}
      >
        {primary}
      </div>

      {/* Resize handle */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          flex: '0 0 auto',
          width: direction === 'horizontal' ? 6 : '100%',
          height: direction === 'vertical' ? 6 : '100%',
          cursor: direction === 'horizontal' ? 'ew-resize' : 'ns-resize',
          background: 'transparent',
          transition: 'background 0.15s ease',
          position: 'relative',
          zIndex: 10
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--arix-accent)'
          e.currentTarget.style.opacity = '0.3'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent'
          e.currentTarget.style.opacity = '1'
        }}
      >
        {direction === 'horizontal' ? (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 3,
              height: 36,
              background: 'var(--arix-border)',
              borderRadius: 2,
              transition: 'background 0.15s ease'
            }}
          />
        ) : (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 36,
              height: 3,
              background: 'var(--arix-border)',
              borderRadius: 2,
              transition: 'background 0.15s ease'
            }}
          />
        )}
      </div>

      <div
        style={{
          flex: `0 0 ${secondarySize}`,
          minWidth: direction === 'horizontal' ? `${minSize}px` : undefined,
          minHeight: direction === 'vertical' ? `${minSize}px` : undefined,
          maxWidth: direction === 'horizontal' ? `${maxSize}px` : undefined,
          maxHeight: direction === 'vertical' ? `${maxSize}px` : undefined,
          overflow: 'auto',
          position: 'relative'
        }}
      >
        {secondary}
      </div>
    </div>
  )
}
