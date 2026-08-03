import React, { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

interface Tip {
  id: string
  title: string
  description: string
  icon?: React.ReactNode
}

interface DiscoveryTipsProps {
  tips: Tip[]
  interval?: number
  onComplete?: () => void
  showProgress?: boolean
}

export const DiscoveryTips: React.FC<DiscoveryTipsProps> = ({
  tips,
  interval = 6000,
  onComplete,
  showProgress = true
}) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [visible, setVisible] = useState(true)
  const timerRef = React.useRef<NodeJS.Timeout | null>(null)
  const progressRef = React.useRef<NodeJS.Timeout | null>(null)
  const [progress, setProgress] = useState(100)

  useEffect(() => {
    if (tips.length === 0) return

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = (prev + 1) % tips.length
        if (next === 0) {
          onComplete?.()
        }
        return next
      })
    }, interval)

    if (showProgress) {
      const startTime = Date.now()
      progressRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime
        const remaining = Math.max(0, 100 - (elapsed / interval) * 100)
        setProgress(remaining)
      }, 50)
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (progressRef.current) clearInterval(progressRef.current)
    }
  }, [tips.length, interval, onComplete, showProgress])

  const goTo = (index: number) => {
    setCurrentIndex(index)
    setProgress(100)
  }

  const next = () => {
    setCurrentIndex((prev) => (prev + 1) % tips.length)
    setProgress(100)
  }

  const prev = () => {
    setCurrentIndex((prev) => (prev - 1 + tips.length) % tips.length)
    setProgress(100)
  }

  if (tips.length === 0 || !visible) return null

  const tip = tips[currentIndex]

  return (
    <div
      style={{
        background: 'var(--arix-bg-elevated)',
        border: '1px solid var(--arix-border)',
        borderRadius: 12,
        padding: 20,
        width: 340,
        maxWidth: '90vw',
        boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
        position: 'relative'
      }}
    >
      <button
        onClick={() => {
          setVisible(false)
          onComplete?.()
        }}
        style={{
          position: 'absolute',
          top: 8,
          right: 8,
          padding: 2,
          background: 'transparent',
          border: 'none',
          color: 'var(--arix-text-secondary)',
          cursor: 'pointer'
        }}
      >
        <X size={12} />
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        {tip.icon && (
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: 'rgba(10,132,255,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--arix-accent)'
            }}
          >
            {tip.icon}
          </div>
        )}
        <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#fff' }}>{tip.title}</h4>
      </div>

      <p
        style={{
          margin: '0 0 16px 0',
          fontSize: 11,
          color: 'var(--arix-text-secondary)',
          lineHeight: 1.5
        }}
      >
        {tip.description}
      </p>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          onClick={prev}
          style={{
            padding: '4px 8px',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <ChevronLeft size={12} />
        </button>

        <div style={{ flex: 1, display: 'flex', gap: 4, justifyContent: 'center' }}>
          {tips.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              style={{
                width: i === currentIndex ? 16 : 6,
                height: 6,
                borderRadius: 3,
                border: 'none',
                background: i === currentIndex ? 'var(--arix-accent)' : 'var(--arix-border)',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            />
          ))}
        </div>

        <button
          onClick={next}
          style={{
            padding: '4px 8px',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <ChevronRight size={12} />
        </button>
      </div>

      {showProgress && (
        <div
          style={{
            height: 2,
            background: 'rgba(255,255,255,0.08)',
            borderRadius: 1,
            marginTop: 12,
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: 'var(--arix-accent)',
              borderRadius: 1,
              transition: 'width 0.05s linear'
            }}
          />
        </div>
      )}
    </div>
  )
}
