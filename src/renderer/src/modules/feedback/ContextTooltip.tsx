import React, { useState, useRef, useEffect } from 'react'

interface ContextTooltipProps {
  content: string | React.ReactNode
  children: React.ReactNode
  placement?: 'top' | 'bottom' | 'left' | 'right'
  delay?: number
  context?: string
}

export const ContextTooltip: React.FC<ContextTooltipProps> = ({
  content,
  children,
  placement = 'top',
  delay = 300,
  context
}) => {
  const [visible, setVisible] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const show = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      setVisible(true)
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        const offset = 8
        const positions = {
          top: { top: rect.top - offset - 30, left: rect.left + rect.width / 2 },
          bottom: { top: rect.bottom + offset, left: rect.left + rect.width / 2 },
          left: { top: rect.top + rect.height / 2, left: rect.left - offset - 120 },
          right: { top: rect.top + rect.height / 2, left: rect.right + offset }
        }
        setCoords(positions[placement])
      }
    }, delay)
  }

  const hide = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => setVisible(false), delay / 2)
  }

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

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
          className="arix-tooltip arix-tooltip-enter"
          style={{
            top: coords.top,
            left: coords.left,
            fontSize: 10,
            padding: '6px 8px',
            borderRadius: 4,
            whiteSpace: 'pre-wrap',
            maxWidth: 250,
            textAlign:
              placement.includes('left') || placement.includes('right') ? 'center' : 'left',
            transform:
              placement === 'top' || placement === 'bottom'
                ? 'translateX(-50%)'
                : placement === 'left'
                  ? 'translateX(-100%)'
                  : 'translateX(0)'
          }}
        >
          {context && (
            <div
              style={{ fontSize: 9, color: 'var(--arix-accent)', marginBottom: 2, fontWeight: 600 }}
            >
              {context}
            </div>
          )}
          {content}
          <div
            style={{
              position: 'absolute',
              width: 0,
              height: 0,
              borderLeft: '4px transparent',
              borderRight: '4px transparent',
              borderTop: '4px solid var(--arix-bg-elevated)',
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
              borderBottom: '4px solid var(--arix-bg-elevated)',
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
