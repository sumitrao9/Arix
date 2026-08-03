import React, { useState, useRef, useEffect } from 'react'
import { HelpCircle } from 'lucide-react'

interface InlineHelpProps {
  content: string | React.ReactNode
  children?: React.ReactNode
  placement?: 'top' | 'bottom' | 'left' | 'right'
  delay?: number
}

export const InlineHelp: React.FC<InlineHelpProps> = ({
  content,
  children,
  placement = 'top',
  delay = 200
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
          top: { top: rect.top - offset - 40, left: rect.left + rect.width / 2 },
          bottom: { top: rect.bottom + offset, left: rect.left + rect.width / 2 },
          left: { top: rect.top + rect.height / 2, left: rect.left - offset - 160 },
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
      style={{ display: 'inline-flex', alignItems: 'center', cursor: 'help', position: 'relative' }}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children || (
        <HelpCircle size={14} color="var(--arix-text-secondary)" style={{ flexShrink: 0 }} />
      )}
      {visible && (
        <div
          style={{
            position: 'fixed',
            top: coords.top,
            left: coords.left,
            background: 'var(--arix-tooltip-bg, #1e1e1e)',
            color: '#fff',
            fontSize: 11,
            padding: '8px 12px',
            borderRadius: 8,
            maxWidth: 280,
            lineHeight: 1.5,
            pointerEvents: 'none',
            zIndex: 9999,
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
            transform:
              placement === 'top' || placement === 'bottom'
                ? 'translateX(-50%)'
                : placement === 'left'
                  ? 'translateX(-100%)'
                  : 'translateX(0)'
          }}
        >
          {content}
        </div>
      )}
    </div>
  )
}
