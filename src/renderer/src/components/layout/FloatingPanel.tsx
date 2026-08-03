import React, { useState, useRef, useCallback } from 'react'
import { X, Maximize2, Minimize2, Move, Pin } from 'lucide-react'

interface FloatingPanelProps {
  title: string
  children: React.ReactNode
  defaultWidth?: number
  defaultHeight?: number
  defaultX?: number
  defaultY?: number
  onClose?: () => void
  pinable?: boolean
  resizable?: boolean
  draggable?: boolean
}

export const FloatingPanel: React.FC<FloatingPanelProps> = ({
  title,
  children,
  defaultWidth = 360,
  defaultHeight = 280,
  defaultX,
  defaultY,
  onClose,
  pinable = true,
  resizable = true,
  draggable = true
}) => {
  const [width, setWidth] = useState(defaultWidth)
  const [height, setHeight] = useState(defaultHeight)
  const [x, setX] = useState(defaultX || window.innerWidth - defaultWidth - 24)
  const [y, setY] = useState(defaultY || 60)
  const [isPinned, setIsPinned] = useState(false)
  const [isMaximized, setIsMaximized] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0 })
  const sizeStartRef = useRef<{ width: number; height: number; startX: number; startY: number }>({
    width: 0,
    height: 0,
    startX: 0,
    startY: 0
  })
  const panelRef = useRef<HTMLDivElement>(null)

  const handleDragStart = useCallback(
    (e: React.MouseEvent) => {
      if (!draggable || (e.target as HTMLElement).closest('.arix-float-controls')) return
      setIsDragging(true)
      dragStartRef.current = { x: e.clientX - x, y: e.clientY - y }
    },
    [draggable, x, y]
  )

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      if (!resizable) return
      e.stopPropagation()
      setIsResizing(true)
      sizeStartRef.current = { width, height, startX: e.clientX, startY: e.clientY }
    },
    [resizable, width, height]
  )

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (isDragging) {
        setX(e.clientX - dragStartRef.current.x)
        setY(e.clientY - dragStartRef.current.y)
      }
      if (isResizing) {
        const newWidth = Math.max(
          200,
          sizeStartRef.current.width + (e.clientX - sizeStartRef.current.startX)
        )
        const newHeight = Math.max(
          150,
          sizeStartRef.current.height + (e.clientY - sizeStartRef.current.startY)
        )
        setWidth(newWidth)
        setHeight(newHeight)
      }
    },
    [isDragging, isResizing]
  )

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    setIsResizing(false)
  }, [])

  React.useEffect(() => {
    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp])

  // Persist position
  React.useEffect(() => {
    localStorage.setItem('arix-float-panel-x', String(x))
    localStorage.setItem('arix-float-panel-y', String(y))
  }, [x, y])

  React.useEffect(() => {
    localStorage.setItem('arix-float-panel-width', String(width))
    localStorage.setItem('arix-float-panel-height', String(height))
  }, [width, height])

  return (
    <div
      ref={panelRef}
      className="arix-floating-panel"
      style={{
        position: 'fixed',
        left: isMaximized ? 0 : x,
        top: isMaximized ? 0 : y,
        width: isMaximized ? '100%' : width,
        height: isMaximized ? '100%' : height,
        background: 'var(--arix-bg-elevated)',
        border: '1px solid var(--arix-border)',
        borderRadius: isMaximized ? 0 : 12,
        boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
        backdropFilter: 'blur(20px)',
        zIndex: isPinned ? 9999 : 9990,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: isMaximized ? 'all 0.2s ease' : 'box-shadow 0.2s ease',
        userSelect: isDragging ? 'none' : 'auto'
      }}
    >
      {/* Title bar */}
      <div
        className="arix-float-controls"
        onMouseDown={handleDragStart}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          background: 'var(--arix-bg-surface)',
          borderBottom: '1px solid var(--arix-border)',
          cursor: draggable ? 'move' : 'default',
          flexShrink: 0
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
          {title}
        </span>
        <div style={{ display: 'flex', gap: 2 }}>
          {pinable && (
            <button
              onClick={() => setIsPinned(!isPinned)}
              title={isPinned ? 'Unpin' : 'Pin'}
              style={{
                background: 'transparent',
                border: 'none',
                color: isPinned ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
                cursor: 'pointer',
                padding: '2px 6px',
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <Pin size={12} fill={isPinned ? 'currentColor' : 'none'} />
            </button>
          )}
          {resizable && (
            <button
              onClick={() => setIsMaximized(!isMaximized)}
              title={isMaximized ? 'Restore' : 'Maximize'}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--arix-text-secondary)',
                cursor: 'pointer',
                padding: '2px 6px',
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center'
              }}
            >
              {isMaximized ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              title="Close"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--arix-text-secondary)',
                cursor: 'pointer',
                padding: '2px 6px',
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', minWidth: 0, minHeight: 0 }}>{children}</div>

      {/* Resize handle */}
      {resizable && !isMaximized && (
        <div
          onMouseDown={handleResizeStart}
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: 16,
            height: 16,
            cursor: 'nwse-resize',
            background: 'linear-gradient(135deg, transparent 50%, var(--arix-border) 50%)',
            borderRadius: '0 0 12px 0'
          }}
        />
      )}
    </div>
  )
}
