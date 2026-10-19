import React, { useState } from 'react'
import {
  X,
  ChevronLeft,
  ChevronRight,
  Star,
  Zap,
  Sparkles,
  Shield,
  Clock,
  Globe
} from 'lucide-react'

interface WhatsNewFeature {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  category: string
}

interface WhatsNewScreenProps {
  visible?: boolean
  version: string
  releaseDate?: string
  features?: WhatsNewFeature[]
  onClose?: () => void
  onSkip?: () => void
  onNext?: () => void
}

const DEFAULT_FEATURES: WhatsNewFeature[] = [
  {
    id: '1',
    title: 'Intelligent Search',
    description:
      'Universal omnibox with quick open, search history, and smart navigation across all modules.',
    icon: <Sparkles size={20} color="#0a84ff" />,
    category: 'Search'
  },
  {
    id: '2',
    title: 'Background Tasks',
    description:
      'Track and manage long-running operations with the collapsible task tray and live progress updates.',
    icon: <Clock size={20} color="var(--arix-warning)" />,
    category: 'Productivity'
  },
  {
    id: '3',
    title: 'Real-time Validation',
    description:
      'Inline field validation with categorized error messages and actionable suggestions.',
    icon: <Shield size={20} color="var(--arix-success)" />,
    category: 'Quality'
  },
  {
    id: '4',
    title: 'Live Progress',
    description:
      'Live updating progress bars with striped and animated variants for all operations.',
    icon: <Zap size={20} color="#a855f7" />,
    category: 'UI'
  },
  {
    id: '5',
    title: 'Cloud Sync',
    description:
      'Seamless cloud synchronization with offline mode support and conflict resolution.',
    icon: <Globe size={20} color="#0a84ff" />,
    category: 'Sync'
  }
]

export const WhatsNewScreen: React.FC<WhatsNewScreenProps> = ({
  visible = true,
  version,
  releaseDate,
  features = DEFAULT_FEATURES,
  onClose,
  onSkip,
  onNext
}) => {
  const [currentIndex, setCurrentIndex] = useState(0)

  if (!visible) return null

  const totalSteps = Math.ceil(features.length / 3)
  const currentStep = Math.floor(currentIndex / 3)
  const pageFeatures = features.slice(currentIndex, currentIndex + 3)

  const next = () => {
    if (currentIndex + 3 < features.length) {
      setCurrentIndex(currentIndex + 3)
    } else {
      onNext?.()
    }
  }

  const prev = () => {
    if (currentIndex - 3 >= 0) {
      setCurrentIndex(currentIndex - 3)
    }
  }

  const skip = () => {
    onSkip?.()
  }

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
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        style={{
          background: 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          borderRadius: 16,
          padding: 0,
          width: 520,
          maxWidth: '90vw',
          maxHeight: '85vh',
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div
          style={{
            padding: '20px 24px 16px',
            borderBottom: '1px solid var(--arix-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#fff' }}>
              What&apos;s New
            </h2>
            <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
              Version {version}
              {releaseDate && ` — ${releaseDate}`}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              padding: 4,
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              borderRadius: 6,
              transition: 'background 0.15s ease'
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: '16px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            overflowY: 'auto',
            flex: 1
          }}
        >
          {pageFeatures.map((feature) => (
            <div
              key={feature.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                padding: '10px 12px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--arix-border)',
                borderRadius: 10,
                transition: 'background 0.15s ease'
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {feature.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 2
                  }}
                >
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 600,
                      color: 'var(--arix-accent)',
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      background: 'rgba(10,132,255,0.1)',
                      padding: '1px 6px',
                      borderRadius: 3
                    }}
                  >
                    {feature.category}
                  </span>
                </div>
                <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#fff' }}>
                  {feature.title}
                </h4>
                <p
                  style={{
                    margin: '4px 0 0 0',
                    fontSize: 11,
                    color: 'var(--arix-text-secondary)',
                    lineHeight: 1.5
                  }}
                >
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: '12px 24px 20px',
            borderTop: '1px solid var(--arix-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {features.map((_, i) => (
              <div
                key={i}
                style={{
                  width: i >= currentIndex && i < currentIndex + 3 ? 16 : 6,
                  height: 6,
                  borderRadius: 3,
                  background:
                    i >= currentIndex && i < currentIndex + 3
                      ? 'var(--arix-accent)'
                      : 'var(--arix-border)',
                  transition: 'all 0.2s ease'
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={skip}
              style={{
                padding: '6px 14px',
                background: 'transparent',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-secondary)',
                cursor: 'pointer',
                fontSize: 12
              }}
            >
              Skip
            </button>
            <button
              onClick={prev}
              disabled={currentIndex === 0}
              style={{
                padding: '6px 14px',
                background: 'transparent',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                cursor: currentIndex === 0 ? 'default' : 'pointer',
                fontSize: 12,
                opacity: currentIndex === 0 ? 0.4 : 1
              }}
            >
              <ChevronLeft size={12} style={{ display: 'inline', marginRight: 4 }} />
              Back
            </button>
            <button
              onClick={next}
              style={{
                padding: '6px 14px',
                background: 'var(--arix-accent)',
                border: 'none',
                borderRadius: 6,
                color: '#fff',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600
              }}
            >
              {currentIndex + 3 >= features.length ? 'Finish' : 'Next'}
              <ChevronRight size={12} style={{ display: 'inline', marginLeft: 4 }} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
