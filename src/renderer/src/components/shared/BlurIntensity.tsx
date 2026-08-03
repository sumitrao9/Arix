import React, { useState, useEffect } from 'react'
import { Save, RotateCcw } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

export const BlurIntensity: React.FC = () => {
  const [blur, setBlur] = useState(() => {
    try {
      return Number(localStorage.getItem('arix-blur-intensity')) || 0
    } catch {
      return 0
    }
  })

  useEffect(() => {
    document.documentElement.style.setProperty('--arix-blur-intensity', `${blur}px`)
    localStorage.setItem('arix-blur-intensity', String(blur))
  }, [blur])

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
        Blur Intensity
      </h3>

      <div
        style={{
          padding: 16,
          border: '1px solid var(--arix-border)',
          borderRadius: 8,
          marginBottom: 12,
          backdropFilter: blur > 0 ? `blur(${blur}px)` : 'none',
          background: blur > 0 ? 'rgba(14, 14, 18, 0.6)' : 'var(--arix-bg-surface)'
        }}
      >
        <div style={{ fontSize: 11, color: '#fff', fontWeight: 600, marginBottom: 4 }}>
          Preview Panel
        </div>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          This panel demonstrates the backdrop blur effect
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={20}
        value={blur}
        onChange={(e) => setBlur(Number(e.target.value))}
        style={{ width: '100%', accentColor: 'var(--arix-accent)' }}
      />
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 9,
          color: 'var(--arix-text-secondary)',
          marginTop: 4
        }}
      >
        <span>None (0px)</span>
        <span>{blur}px</span>
        <span>Heavy (20px)</span>
      </div>
    </div>
  )
}
