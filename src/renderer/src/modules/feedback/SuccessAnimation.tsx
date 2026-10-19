import React, { useEffect, useState } from 'react'
import { Check } from 'lucide-react'

interface SuccessAnimationProps {
  message: string
  duration?: number
  onComplete?: () => void
  size?: number
}

export const SuccessAnimation: React.FC<SuccessAnimationProps> = ({
  message,
  duration = 3000,
  onComplete,
  size = 48
}) => {
  const [visible, setVisible] = useState(true)
  const [progress, setProgress] = useState(100)
  const timerRef = React.useRef<NodeJS.Timeout | null>(null)
  const progressRef = React.useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const startTime = Date.now()
    timerRef.current = setTimeout(() => {
      setVisible(false)
      setTimeout(() => onComplete?.(), 400)
    }, duration)

    progressRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100)
      setProgress(remaining)
    }, 50)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      if (progressRef.current) clearInterval(progressRef.current)
    }
  }, [duration, onComplete])

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        padding: 32,
        opacity: visible ? 1 : 0,
        transform: visible ? 'scale(1)' : 'scale(0.8)',
        transition: 'all 0.4s cubic-bezier(0.4,0,0.2,1)'
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: 'rgba(34,197,94,0.12)',
          border: '2px solid rgba(34,197,94,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: 'arix-success-check 0.4s ease-out'
        }}
      >
        <Check
          size={size * 0.45}
          color="var(--arix-success)"
          strokeWidth={2.5}
          style={{
            strokeDasharray: 100,
            strokeDashoffset: 0,
            animation: 'arix-success-check 0.4s ease-out forwards'
          }}
        />
      </div>
      <p
        style={{
          margin: 0,
          fontSize: 13,
          color: 'var(--arix-text-primary)',
          fontWeight: 500,
          textAlign: 'center'
        }}
      >
        {message}
      </p>
      <div
        style={{
          width: 120,
          height: 4,
          background: 'rgba(255,255,255,0.08)',
          borderRadius: 2,
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progress}%`,
            background: 'var(--arix-success)',
            borderRadius: 2,
            transition: 'width 0.05s linear'
          }}
        />
      </div>
    </div>
  )
}
