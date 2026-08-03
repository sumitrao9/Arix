import React, { useEffect, useState } from 'react'
import { X, Undo2 } from 'lucide-react'

interface ToastProps {
  message: string
  duration?: number
  onUndo?: () => void
  onClose?: () => void
  variant?: 'info' | 'success' | 'warning' | 'error'
  showProgress?: boolean
}

const variantColors = {
  info: { bg: 'rgba(10,132,255,0.12)', border: 'rgba(10,132,255,0.3)', accent: '#0a84ff' },
  success: { bg: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.3)', accent: '#22c55e' },
  warning: { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)', accent: '#f59e0b' },
  error: { bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.3)', accent: '#ef4444' }
}

export const Toast: React.FC<ToastProps> = ({
  message,
  duration = 5000,
  onUndo,
  onClose,
  variant = 'info',
  showProgress = true
}) => {
  const [visible, setVisible] = useState(true)
  const [progress, setProgress] = useState(100)
  const [undoing, setUndoing] = useState(false)
  const timerRef = React.useRef<NodeJS.Timeout | null>(null)
  const progressRef = React.useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const startTime = Date.now()
    const totalMs = duration

    timerRef.current = setTimeout(() => {
      setVisible(false)
      setTimeout(() => onClose?.(), 300)
    }, totalMs)

    progressRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime
      const remaining = Math.max(0, 100 - (elapsed / totalMs) * 100)
      setProgress(remaining)
    }, 50)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      if (progressRef.current) clearInterval(progressRef.current)
    }
  }, [duration, onClose])

  const handleUndo = () => {
    setUndoing(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    if (progressRef.current) clearInterval(progressRef.current)
    onUndo?.()
    setTimeout(() => {
      setVisible(false)
      onClose?.()
    }, 300)
  }

  const c = variantColors[variant]

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        pointerEvents: 'none'
      }}
    >
      <div
        style={{
          background: c.bg,
          border: `1px solid ${c.border}`,
          borderRadius: 10,
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          minWidth: 280,
          maxWidth: 400,
          pointerEvents: 'auto',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateX(0)' : 'translateX(100%)',
          transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)'
        }}
      >
        <div
          style={{
            width: 4,
            height: '100%',
            position: 'absolute',
            left: 0,
            top: 0,
            background: c.accent,
            borderRadius: '10px 0 0 10px'
          }}
        />
        <span style={{ flex: 1, fontSize: 12, color: '#fff', lineHeight: 1.4 }}>{message}</span>
        {onUndo && (
          <button
            onClick={handleUndo}
            disabled={undoing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '4px 8px',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 6,
              color: c.accent,
              cursor: undoing ? 'default' : 'pointer',
              fontSize: 11,
              fontWeight: 500,
              opacity: undoing ? 0.5 : 1
            }}
          >
            <Undo2 size={10} />
            Undo
          </button>
        )}
        <button
          onClick={() => {
            setVisible(false)
            if (timerRef.current) clearTimeout(timerRef.current)
            if (progressRef.current) clearInterval(progressRef.current)
            onClose?.()
          }}
          style={{
            padding: 2,
            background: 'transparent',
            border: 'none',
            color: 'rgba(255,255,255,0.5)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <X size={12} />
        </button>
      </div>
      {showProgress && (
        <div
          style={{
            height: 3,
            background: 'rgba(255,255,255,0.08)',
            borderRadius: 2,
            overflow: 'hidden',
            marginLeft: 12,
            marginRight: 12
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: c.accent,
              borderRadius: 2,
              transition: 'width 0.05s linear'
            }}
          />
        </div>
      )}
    </div>
  )
}
