import React, { useState, useEffect } from 'react'
import { Loader2, Check, AlertCircle, Clock, ChevronDown, ChevronUp } from 'lucide-react'

interface LoadingStep {
  id: string
  label: string
  status: 'pending' | 'active' | 'complete' | 'error'
  description?: string
}

interface IntelligentLoadingScreenProps {
  steps: LoadingStep[]
  activeStepId?: string
  onCancel?: () => void
  showSteps?: boolean
  message?: string
}

export const IntelligentLoadingScreen: React.FC<IntelligentLoadingScreenProps> = ({
  steps,
  activeStepId,
  onCancel,
  showSteps = true,
  message
}) => {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const formatElapsed = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const activeIndex = steps.findIndex((s) => s.id === activeStepId)
  const completedCount = steps.filter((s) => s.status === 'complete').length
  const progress = steps.length > 0 ? (completedCount / steps.length) * 100 : 0

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(10px)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <div
        style={{
          background: 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          borderRadius: 16,
          padding: 32,
          width: 440,
          maxWidth: '90vw',
          boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
          display: 'flex',
          flexDirection: 'column',
          gap: 20
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <Loader2
            size={36}
            color="var(--arix-accent)"
            style={{ animation: 'arix-spin 0.8s linear infinite' }}
          />
          <h3
            style={{
              margin: 0,
              fontSize: 16,
              fontWeight: 600,
              color: '#fff',
              textAlign: 'center'
            }}
          >
            {message || 'Loading...'}
          </h3>
          <span
            style={{
              fontSize: 11,
              color: 'var(--arix-text-secondary)'
            }}
          >
            {formatElapsed(elapsed)}
          </span>
        </div>

        <div
          style={{
            height: 6,
            background: 'rgba(255,255,255,0.08)',
            borderRadius: 3,
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: 'var(--arix-accent)',
              borderRadius: 3,
              transition: 'width 0.4s ease'
            }}
          />
        </div>

        {showSteps && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              maxHeight: 200,
              overflowY: 'auto'
            }}
          >
            {steps.map((step, i) => {
              const StepIcon =
                step.status === 'complete'
                  ? Check
                  : step.status === 'error'
                    ? AlertCircle
                    : step.status === 'active'
                      ? Loader2
                      : Clock

              return (
                <div
                  key={step.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '6px 8px',
                    borderRadius: 8,
                    background: step.status === 'active' ? 'rgba(10,132,255,0.06)' : 'transparent',
                    transition: 'background 0.2s ease'
                  }}
                >
                  <StepIcon
                    size={14}
                    color={
                      step.status === 'complete'
                        ? 'var(--arix-success)'
                        : step.status === 'error'
                          ? 'var(--arix-danger)'
                          : step.status === 'active'
                            ? 'var(--arix-accent)'
                            : 'var(--arix-text-secondary)'
                    }
                    style={
                      step.status === 'active'
                        ? { animation: 'arix-spin 0.8s linear infinite' }
                        : {}
                    }
                  />
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 12,
                        color: step.status === 'active' ? '#fff' : 'var(--arix-text-secondary)',
                        fontWeight: step.status === 'active' ? 600 : 400
                      }}
                    >
                      {step.label}
                    </div>
                    {step.description && (
                      <div
                        style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                      >
                        {step.description}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {onCancel && (
          <button
            onClick={onCancel}
            style={{
              padding: '8px 16px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              transition: 'all 0.15s ease'
            }}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}
