import React, { useState, useEffect } from 'react'
import { X, ChevronLeft, ChevronRight, SkipForward, Check } from 'lucide-react'

interface OnboardingStep {
  id: string
  title: string
  description: string
  targetSelector?: string
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center'
}

const DEFAULT_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Arix',
    description: 'Your powerful desktop automation and lead generation platform.',
    position: 'center'
  },
  {
    id: 'files',
    title: 'File Explorer',
    description: 'Browse, preview, and manage files with gallery, list, grid, and column views.',
    targetSelector: '[data-tour="files"]',
    position: 'bottom'
  },
  {
    id: 'preview',
    title: 'File Previews',
    description:
      'Press Space or click a file to see instant previews of images, PDFs, videos, and more.',
    targetSelector: '[data-tour="preview"]',
    position: 'bottom'
  },
  {
    id: 'tags',
    title: 'File Tags & Colors',
    description:
      'Organize files with color tags and custom labels for quick visual identification.',
    targetSelector: '[data-tour="tags"]',
    position: 'bottom'
  },
  {
    id: 'shortcuts',
    title: 'Keyboard Shortcuts',
    description: 'Use Ctrl+K for command palette, Space for Quick Look, and Tab to cycle views.',
    targetSelector: '[data-tour="shortcuts"]',
    position: 'bottom'
  }
]

interface InteractiveOnboardingProps {
  steps?: OnboardingStep[]
  onComplete: () => void
  autoStart?: boolean
}

export const InteractiveOnboarding: React.FC<InteractiveOnboardingProps> = ({
  steps = DEFAULT_STEPS,
  onComplete,
  autoStart = false
}) => {
  const [active, setActive] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)

  useEffect(() => {
    if (autoStart) {
      const hasSeenTour = localStorage.getItem('arix-onboarding-complete')
      if (!hasSeenTour) {
        const timer = setTimeout(() => {
          setActive(true)
          document.body.style.overflow = 'hidden'
        }, 500)
        return () => clearTimeout(timer)
      }
    }
    return () => {}
  }, [autoStart])

  const startTour = () => {
    const hasSeenTour = localStorage.getItem('arix-onboarding-complete')
    if (hasSeenTour) return
    setActive(true)
    setCurrentStep(0)
    document.body.style.overflow = 'hidden'
  }

  const next = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      finish()
    }
  }

  const prev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const finish = () => {
    setActive(false)
    localStorage.setItem('arix-onboarding-complete', 'true')
    document.body.style.overflow = ''
    onComplete()
  }

  const skip = () => {
    finish()
    localStorage.setItem('arix-onboarding-skipped', 'true')
  }

  useEffect(() => {
    const onKeydown = (e: KeyboardEvent) => {
      if (!active) return
      if (e.key === 'Escape') skip()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    document.addEventListener('keydown', onKeydown)
    return () => document.removeEventListener('keydown', onKeydown)
  }, [active, currentStep])

  useEffect(() => {
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <>
      {!active && (
        <button
          onClick={startTour}
          data-tour="onboarding-trigger"
          style={{
            position: 'fixed',
            bottom: 16,
            right: 16,
            zIndex: 9998,
            padding: '6px 12px',
            background: 'var(--arix-accent)',
            border: 'none',
            borderRadius: '24px',
            color: '#fff',
            fontSize: 10,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)'
          }}
        >
          <Check size={10} /> Take a tour
        </button>
      )}

      {active && (
        <>
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none'
            }}
          />
          <div
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 10000,
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              width: 360,
              boxShadow: '0 16px 64px rgba(0,0,0,0.6)',
              pointerEvents: 'auto'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8
              }}
            >
              <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#fff' }}>
                {steps[currentStep]?.title || 'Step'}
              </h4>
              <button
                onClick={finish}
                style={{
                  padding: 2,
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer'
                }}
              >
                <X size={14} />
              </button>
            </div>

            <p
              style={{
                margin: '0 0 12px 0',
                fontSize: 11,
                color: 'var(--arix-text-secondary)',
                lineHeight: 1.5
              }}
            >
              {steps[currentStep]?.description || ''}
            </p>

            {steps[currentStep]?.targetSelector && (
              <div
                style={{
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)',
                  marginBottom: 12,
                  padding: 6,
                  background: 'rgba(0,0,0,0.2)',
                  borderRadius: 4
                }}
              >
                Highlight: {steps[currentStep]?.targetSelector}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  onClick={prev}
                  disabled={currentStep === 0}
                  style={{
                    padding: '4px 8px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-text-secondary)',
                    fontSize: 10,
                    cursor: 'pointer',
                    opacity: currentStep === 0 ? 0.5 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2
                  }}
                >
                  <ChevronLeft size={10} /> Previous
                </button>
                <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                  Step {currentStep + 1} of {steps.length}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={skip}
                  style={{
                    padding: '6px 10px',
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-text-secondary)',
                    fontSize: 10,
                    cursor: 'pointer'
                  }}
                >
                  <SkipForward size={10} /> Skip
                </button>
                <button
                  onClick={next}
                  style={{
                    padding: '6px 12px',
                    background: 'var(--arix-accent)',
                    border: 'none',
                    borderRadius: 4,
                    color: '#fff',
                    fontSize: 10,
                    cursor: 'pointer'
                  }}
                >
                  {currentStep === steps.length - 1 ? 'Finish' : 'Next'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 4, marginTop: 8, justifyContent: 'center' }}>
              {steps.map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: i === currentStep ? 'var(--arix-accent)' : 'var(--arix-border)',
                    transition: 'background 0.2s'
                  }}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </>
  )
}
