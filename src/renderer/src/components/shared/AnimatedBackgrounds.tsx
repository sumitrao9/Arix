import React, { useState } from 'react'
import { Play, Pause, Save, RotateCcw, Sparkles } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface AnimationOption {
  id: string
  name: string
  type: 'gradient' | 'particle' | 'wave' | 'none'
  preview: string
}

const ANIMATION_OPTIONS: AnimationOption[] = [
  { id: 'none', name: 'None', type: 'none', preview: 'var(--arix-bg)' },
  {
    id: 'gradient-pulse',
    name: 'Gradient Pulse',
    type: 'gradient',
    preview: 'linear-gradient(135deg, #0a0a0a, #1a0a2e, #0a1a2e)'
  },
  {
    id: 'particle-flow',
    name: 'Particle Flow',
    type: 'particle',
    preview: 'radial-gradient(circle at 50% 50%, #1a1a2e 0%, #0a0a0a 100%)'
  },
  {
    id: 'wave-slide',
    name: 'Wave Slide',
    type: 'wave',
    preview: 'linear-gradient(180deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%)'
  },
  {
    id: 'subtle-drift',
    name: 'Subtle Drift',
    type: 'gradient',
    preview: 'linear-gradient(45deg, #0a0a0a 0%, #0a1a2e 50%, #0a0a0a 100%)'
  },
  {
    id: 'neon-pulse',
    name: 'Neon Pulse',
    type: 'gradient',
    preview: 'linear-gradient(135deg, #0a0a0a 0%, #ff003c 50%, #0a0a0a 100%)'
  }
]

export const AnimatedBackgrounds: React.FC = () => {
  const [selectedAnimation, setSelectedAnimation] = useState('none')
  const [isAnimating, setIsAnimating] = useState(false)

  const handleApply = (id: string) => {
    setSelectedAnimation(id)
    const option = ANIMATION_OPTIONS.find((a) => a.id === id)
    if (option && option.type !== 'none') {
      setIsAnimating(true)
      document.documentElement.setAttribute('data-animation', id)
    } else {
      setIsAnimating(false)
      document.documentElement.removeAttribute('data-animation')
    }
  }

  return (
    <div style={{ padding: 12 }}>
      <h3
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: '#fff',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Sparkles size={14} /> Animated Backgrounds
      </h3>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
          gap: 8
        }}
      >
        {ANIMATION_OPTIONS.map((anim) => (
          <div
            key={anim.id}
            onClick={() => handleApply(anim.id)}
            style={{
              borderRadius: 8,
              overflow: 'hidden',
              border:
                selectedAnimation === anim.id
                  ? '2px solid var(--arix-accent)'
                  : '1px solid var(--arix-border)',
              background: 'var(--arix-bg-surface)',
              cursor: 'pointer',
              transition: 'border-color 0.2s'
            }}
          >
            <div
              style={{
                height: 50,
                background: anim.preview,
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              {anim.type !== 'none' && isAnimating && selectedAnimation === anim.id && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(255,255,255,0.1)',
                    animation: 'pulse 2s ease-in-out infinite'
                  }}
                />
              )}
            </div>
            <div style={{ padding: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: '#fff' }}>{anim.name}</div>
              <div style={{ fontSize: 8, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                {anim.type}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
        <button
          onClick={() => handleApply(selectedAnimation)}
          style={{
            padding: '6px 12px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: '#3b82f6',
            border: 'none',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Play size={10} /> {isAnimating ? 'Restart' : 'Apply'}
        </button>
        <button
          onClick={() => handleApply('none')}
          style={{
            padding: '6px 12px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            color: 'var(--arix-text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Pause size={10} /> Stop All
        </button>
      </div>
    </div>
  )
}
