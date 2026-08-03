import React, { useState, useEffect } from 'react'

interface MinimapProps {
  enabled?: boolean
  zoom?: number
  onZoomChange?: (zoom: number) => void
}

export const Minimap: React.FC<MinimapProps> = ({
  enabled = false,
  zoom = 1,
  onZoomChange
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [viewportRect, setViewportRect] = useState({ x: 0, y: 0, width: 0, height: 0 })

  useEffect(() => {
    const updateViewport = () => {
      setViewportRect({
        x: window.scrollX || 0,
        y: window.scrollY || 0,
        width: window.innerWidth,
        height: window.innerHeight
      })
    }
    updateViewport()
    window.addEventListener('scroll', updateViewport, { passive: true })
    window.addEventListener('resize', updateViewport)
    return () => {
      window.removeEventListener('scroll', updateViewport)
      window.removeEventListener('resize', updateViewport)
    }
  }, [])

  if (!enabled) return null

  const minimapWidth = 160
  const minimapHeight = 120
  const scaleX = minimapWidth / (window.innerWidth * zoom)
  const scaleY = minimapHeight / (window.innerHeight * zoom)

  return (
    <div
      className="arix-minimap"
      style={{
        position: 'fixed',
        bottom: 40,
        right: 16,
        width: minimapWidth,
        height: minimapHeight,
        background: 'var(--arix-bg-surface)',
        border: '1px solid var(--arix-border)',
        borderRadius: 8,
        boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
        backdropFilter: 'blur(12px)',
        zIndex: 9998,
        overflow: 'hidden',
        cursor: 'pointer'
      }}
      onClick={() => setIsOpen(!isOpen)}
    >
      {/* Viewport indicator */}
      <div
        style={{
          position: 'absolute',
          left: viewportRect.x * scaleX,
          top: viewportRect.y * scaleY,
          width: viewportRect.width * scaleX,
          height: viewportRect.height * scaleY,
          border: '1px solid var(--arix-accent)',
          background: 'rgba(10, 132, 255, 0.08)',
          borderRadius: 2,
          pointerEvents: 'none',
          transition: 'all 0.15s ease'
        }}
      />

      {/* Zoom controls */}
      {isOpen && onZoomChange && (
        <div
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            background: 'var(--arix-bg-elevated)',
            borderRadius: 6,
            padding: 4,
            border: '1px solid var(--arix-border)'
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation()
              onZoomChange(Math.min(zoom * 1.2, 3))
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              padding: '2px 6px',
              fontSize: 10,
              borderRadius: 4
            }}
          >
            +
          </button>
          <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)', textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onZoomChange(Math.max(zoom / 1.2, 0.25))
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              padding: '2px 6px',
              fontSize: 10,
              borderRadius: 4
            }}
          >
            −
          </button>
        </div>
      )}

      {/* Grid lines for visual reference */}
      <svg
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0.15
        }}
      >
        <line x1="0" y1="50%" x2="100%" y2="50%" stroke="var(--arix-border)" strokeWidth="0.5" />
        <line x1="50%" y1="0" x2="50%" y2="100%" stroke="var(--arix-border)" strokeWidth="0.5" />
      </svg>
    </div>
  )
}
