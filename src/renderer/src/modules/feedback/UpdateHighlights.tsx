import React from 'react'
import { ArrowRight, Check, Sparkles, Bug, Rocket, Zap } from 'lucide-react'

interface HighlightItem {
  id: string
  title: string
  description: string
  type?: 'feature' | 'improvement' | 'bugfix' | 'performance'
  icon?: React.ReactNode
}

interface UpdateHighlightsProps {
  version: string
  date?: string
  highlights?: HighlightItem[]
  onDismiss?: () => void
  onViewDetails?: () => void
}

const typeConfig = {
  feature: {
    icon: <Sparkles size={14} color="var(--arix-accent)" />,
    color: 'var(--arix-accent)',
    bg: 'rgba(10,132,255,0.08)',
    border: 'rgba(10,132,255,0.2)'
  },
  improvement: {
    icon: <Rocket size={14} color="var(--arix-success)" />,
    color: 'var(--arix-success)',
    bg: 'rgba(34,197,94,0.08)',
    border: 'rgba(34,197,94,0.2)'
  },
  bugfix: {
    icon: <Bug size={14} color="var(--arix-warning)" />,
    color: 'var(--arix-warning)',
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.2)'
  },
  performance: {
    icon: <Zap size={14} color="var(--arix-accent-2)" />,
    color: 'var(--arix-accent-2)',
    bg: 'rgba(168,85,247,0.08)',
    border: 'rgba(168,85,247,0.2)'
  }
}

export const UpdateHighlights: React.FC<UpdateHighlightsProps> = ({
  version,
  date,
  highlights = [],
  onDismiss,
  onViewDetails
}) => {
  const defaultHighlights: HighlightItem[] = [
    {
      id: '1',
      title: 'Improved Performance',
      description: 'Faster load times and smoother interactions across the application.',
      type: 'performance'
    },
    {
      id: '2',
      title: 'New Search Features',
      description: 'Universal omnibox with quick open, search history, and smart navigation.',
      type: 'feature'
    },
    {
      id: '3',
      title: 'Bug Fixes',
      description: 'Resolved issues with file previews, background tasks, and session persistence.',
      type: 'bugfix'
    },
    {
      id: '4',
      title: 'UI Enhancements',
      description: 'Refined component styling, better theming support, and improved accessibility.',
      type: 'improvement'
    }
  ]

  const items = highlights.length > 0 ? highlights : defaultHighlights

  return (
    <div
      style={{
        background: 'var(--arix-bg-elevated)',
        border: '1px solid var(--arix-border)',
        borderRadius: 12,
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={16} color="var(--arix-accent)" />
          <div>
            <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#fff' }}>
              What&apos;s New in v{version}
            </h3>
            {date && (
              <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>{date}</span>
            )}
          </div>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            style={{
              padding: 2,
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer'
            }}
          >
            <Check size={14} />
          </button>
        )}
      </div>

      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((item) => {
          const config = typeConfig[item.type || 'feature']
          const Icon = item.icon || config.icon

          return (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '8px 10px',
                background: config.bg,
                border: `1px solid ${config.border}`,
                borderRadius: 8
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: 'rgba(255,255,255,0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: 2
                }}
              >
                {Icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>{item.title}</div>
                <p
                  style={{
                    margin: '2px 0 0 0',
                    fontSize: 11,
                    color: 'var(--arix-text-secondary)',
                    lineHeight: 1.4
                  }}
                >
                  {item.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {onViewDetails && (
        <div
          style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--arix-border)',
            display: 'flex',
            justifyContent: 'flex-end'
          }}
        >
          <button
            onClick={onViewDetails}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '6px 12px',
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-accent)',
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 500,
              transition: 'all 0.15s ease'
            }}
          >
            View All Details
            <ArrowRight size={10} />
          </button>
        </div>
      )}
    </div>
  )
}
