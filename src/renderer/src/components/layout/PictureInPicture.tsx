import React, { useState, useEffect, useRef } from 'react'

interface PictureInPictureProps {
  src: string
  title?: string
  onClose?: () => void
}

export const PictureInPicture: React.FC<PictureInPictureProps> = ({
  src,
  title = 'Picture in Picture',
  onClose
}) => {
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [size, setSize] = useState({ width: 320, height: 240 })
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0 })
  const sizeStartRef = useRef<{ width: number; height: number; startX: number; startY: number }>({
    width: 0,
    height: 0,
    startX: 0,
    startY: 0
  })
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const saved = localStorage.getItem('arix-pip-state')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setPosition(parsed.position || { x: 0, y: 0 })
        setSize(parsed.size || { width: 320, height: 240 })
      } catch {}
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('arix-pip-state', JSON.stringify({ position, size }))
  }, [position, size])

  const handleDragStart = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.arix-pip-controls')) return
    setIsDragging(true)
    dragStartRef.current = { x: e.clientX - position.x, y: e.clientY - position.y }
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y
      })
    }
    if (isResizing && panelRef.current) {
      const newWidth = Math.max(
        200,
        sizeStartRef.current.width + (e.clientX - sizeStartRef.current.startX)
      )
      const newHeight = Math.max(
        150,
        sizeStartRef.current.height + (e.clientY - sizeStartRef.current.startY)
      )
      setSize({ width: newWidth, height: newHeight })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
    setIsResizing(false)
  }

  useEffect(() => {
    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, isResizing, size])

  const handleResizeStart = (e: React.MouseEvent) => {
    setIsResizing(true)
    sizeStartRef.current = {
      width: size.width,
      height: size.height,
      startX: e.clientX,
      startY: e.clientY
    }
    setSize((prev) => ({
      ...prev,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: prev.width,
      startHeight: prev.height
    }))
  }

  return (
    <div
      ref={panelRef}
      className="arix-pip-panel"
      style={{
        position: 'fixed',
        left: position.x,
        top: position.y,
        width: isMinimized ? 200 : size.width,
        height: isMinimized ? 36 : size.height,
        background: 'var(--arix-bg-elevated)',
        border: '1px solid var(--arix-border)',
        borderRadius: 12,
        boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
        backdropFilter: 'blur(16px)',
        zIndex: 9999,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: isMinimized ? 'height 0.2s ease' : 'none',
        userSelect: isDragging ? 'none' : 'auto'
      }}
    >
      {/* Title bar */}
      <div
        className="arix-pip-controls"
        onMouseDown={handleDragStart}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 10px',
          background: 'var(--arix-bg-surface)',
          borderBottom: '1px solid var(--arix-border)',
          cursor: 'move',
          flexShrink: 0
        }}
      >
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
          {title}
        </span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              padding: '2px 6px',
              borderRadius: 4,
              fontSize: 11
            }}
            title={isMinimized ? 'Restore' : 'Minimize'}
          >
            {isMinimized ? '□' : '_'}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--arix-text-secondary)',
                cursor: 'pointer',
                padding: '2px 6px',
                borderRadius: 4,
                fontSize: 11
              }}
              title="Close"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <iframe
            src={src}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              background: '#000'
            }}
            title={title}
            sandbox="allow-scripts allow-same-origin"
          />
          {/* Resize handle */}
          <div
            onMouseDown={handleResizeStart}
            style={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              width: 16,
              height: 16,
              cursor: 'nwse-resize',
              background: 'linear-gradient(135deg, transparent 50%, var(--arix-border) 50%)'
            }}
          />
        </div>
      )}
    </div>
  )
}
