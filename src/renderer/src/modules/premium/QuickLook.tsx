import React, { useState, useEffect } from 'react'

interface QuickLookProps {
  open: boolean
  onClose: () => void
  content?: React.ReactNode
  title?: string
  size?: { width: number; height: number }
}

export const QuickLook: React.FC<QuickLookProps> = ({
  open,
  onClose,
  content,
  title = 'Quick Look',
  size = { width: 520, height: 380 }
}) => {
  const [scale, setScale] = useState(0.95)
  const [opacity, setOpacity] = useState(0)

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        setScale(1)
        setOpacity(1)
      })
    } else {
      setScale(0.95)
      setOpacity(0)
    }
  }, [open])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.45)',
        backdropFilter: 'blur(6px)'
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: size.width,
          height: size.height,
          background: 'var(--arix-bg-elevated)',
          borderRadius: 12,
          border: '1px solid var(--arix-border)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          transform: `scale(${scale})`,
          opacity,
          transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderBottom: '1px solid var(--arix-border)',
            background: 'rgba(0,0,0,0.2)'
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
            {title}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)'
              }}
            />
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)'
              }}
            />
            <div
              onClick={onClose}
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: 'var(--arix-accent)',
                cursor: 'pointer'
              }}
            />
          </div>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: 16, color: 'var(--arix-text-primary)' }}>
          {content}
        </div>
      </div>
    </div>
  )
}
