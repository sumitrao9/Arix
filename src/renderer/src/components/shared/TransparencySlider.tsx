import React, { useState, useEffect } from 'react'
import { Eye, Save, RotateCcw } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

export const TransparencySlider: React.FC = () => {
  const [opacity, setOpacity] = useState(() => {
    try {
      return Number(localStorage.getItem('arix-window-opacity')) || 100
    } catch {
      return 100
    }
  })

  useEffect(() => {
    const alpha = opacity / 100
    document.documentElement.style.setProperty('--arix-window-opacity', String(alpha))
    document.body.style.opacity = String(alpha)
    localStorage.setItem('arix-window-opacity', String(opacity))
  }, [opacity])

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
        <Eye size={14} /> Window Transparency
      </h3>

      <div
        style={{
          padding: 16,
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 8,
          marginBottom: 12,
          opacity: opacity / 100
        }}
      >
        <div style={{ fontSize: 11, color: '#fff', fontWeight: 600, marginBottom: 4 }}>
          Preview Window
        </div>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          This panel shows the current transparency level
        </div>
      </div>

      <input
        type="range"
        min={20}
        max={100}
        value={opacity}
        onChange={(e) => setOpacity(Number(e.target.value))}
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
        <span>20% (Frosted)</span>
        <span>{opacity}%</span>
        <span>100% (Opaque)</span>
      </div>
    </div>
  )
}
