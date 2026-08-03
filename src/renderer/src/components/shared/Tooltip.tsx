import React, { useState, useRef, useEffect } from 'react'

interface TooltipProps {
  content: string | React.ReactNode
  children: React.ReactNode
  placement?: 'top' | 'bottom' | 'left' | 'right'
  delay?: number
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  placement = 'top',
  delay = 300
}) => {
  const [visible, setVisible] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const show = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => setVisible(true), delay) as unknown as NodeJS.Timeout
  }

  const hide = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => setVisible(false), delay / 2) as unknown as NodeJS.Timeout
  }

  const [coords, setCoords] = useState({ top: 0, left: 0 })

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  useEffect(() => {
    if (visible && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      const offset = 8
      const positions = {
        top: {
          top: rect.top - offset - (typeof content === 'string' ? 24 : 30),
          left: rect.left + rect.width / 2
        },
        bottom: { top: rect.bottom + offset, left: rect.left + rect.width / 2 },
        left: { top: rect.top + rect.height / 2, left: rect.left - offset - 120 },
        right: { top: rect.top + rect.height / 2, left: rect.right + offset }
      }
      setCoords(positions[placement])
    }
  }, [visible, placement, content])

  return (
    <div
      ref={containerRef}
      style={{ display: 'inline-block', cursor: 'inherit' }}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {visible && (
        <div
          style={{
            position: 'fixed',
            top: coords.top,
            left: coords.left,
            background: 'var(--arix-tooltip-bg, #1e1e1e)',
            color: '#fff',
            fontSize: 10,
            padding: '6px 8px',
            borderRadius: 4,
            whiteSpace: 'pre-wrap',
            maxWidth: 200,
            pointerEvents: 'none',
            zIndex: 9999,
            textAlign:
              placement.includes('left') || placement.includes('right') ? 'center' : 'left',
            transform:
              placement === 'top' || placement === 'bottom'
                ? 'translateX(-50%)'
                : placement === 'left'
                  ? 'translateX(-100%)'
                  : 'translateX(0)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
          }}
        >
          {content}
          <div
            style={{
              position: 'absolute',
              width: 0,
              height: 0,
              borderLeft: '4px transparent',
              borderRight: '4px transparent',
              borderTop: '4px solid var(--arix-tooltip-bg, #1e1e1e)',
              top: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              display: placement === 'top' ? 'none' : 'block'
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: 0,
              height: 0,
              borderLeft: '4px transparent',
              borderRight: '4px transparent',
              borderBottom: '4px solid var(--arix-tooltip-bg, #1e1e1e)',
              bottom: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              display: placement === 'bottom' ? 'none' : 'block'
            }}
          />
        </div>
      )}
    </div>
  )
}
