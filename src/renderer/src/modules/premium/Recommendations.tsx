import React, { useState, useEffect } from 'react'

interface Recommendation {
  id: string
  title: string
  description: string
  score: number
  reason?: string
  icon?: React.ReactNode
}

interface RecommendationsProps {
  items: Recommendation[]
  onAccept?: (id: string) => void
  onDismiss?: (id: string) => void
}

export const Recommendations: React.FC<RecommendationsProps> = ({ items, onAccept, onDismiss }) => {
  const [visible, setVisible] = useState<Set<string>>(new Set(items.map((i) => i.id)))
  const [hovered, setHovered] = useState<string | null>(null)

  useEffect(() => {
    setVisible(new Set(items.map((i) => i.id)))
  }, [items])

  const visibleItems = items.filter((i) => visible.has(i.id))

  return (
    <div className="arix-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            Recommendations
          </div>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
            Smart engine hooks — no AI
          </div>
        </div>
        <span className="arix-badge arix-badge-primary">{visibleItems.length}</span>
      </div>
      <div style={{ maxHeight: 320, overflowY: 'auto' }}>
        {visibleItems.map((item) => (
          <div
            key={item.id}
            onMouseEnter={() => setHovered(item.id)}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid var(--arix-border)',
              background: hovered === item.id ? 'var(--arix-bg-hover)' : 'transparent',
              transition: 'background 0.1s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <span style={{ fontSize: 14, display: 'flex', marginTop: 1 }}>
                {item.icon || '💡'}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                  {item.description}
                </div>
                {item.reason && (
                  <div
                    style={{ fontSize: 9, color: 'var(--arix-accent)', marginTop: 3, opacity: 0.8 }}
                  >
                    Reason: {item.reason}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 4, marginTop: 6, alignItems: 'center' }}>
                  <div
                    style={{
                      flex: 1,
                      height: 3,
                      background: 'var(--arix-border)',
                      borderRadius: 2,
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        width: `${item.score * 100}%`,
                        height: '100%',
                        background: 'var(--arix-accent)',
                        borderRadius: 2,
                        transition: 'width 0.3s ease'
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                    {Math.round(item.score * 100)}%
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="arix-btn arix-btn-primary arix-btn-sm"
                  onClick={() => onAccept?.(item.id)}
                >
                  Accept
                </button>
                <button
                  className="arix-btn arix-btn-ghost arix-btn-sm"
                  onClick={() => {
                    onDismiss?.(item.id)
                    setVisible((prev) => {
                      const next = new Set(prev)
                      next.delete(item.id)
                      return next
                    })
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
