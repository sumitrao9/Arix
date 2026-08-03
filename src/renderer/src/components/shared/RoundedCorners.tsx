import React, { useState, useEffect } from 'react'
import { CornerDownLeft, Save, RotateCcw } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

export const RoundedCorners: React.FC = () => {
  const [borderRadius, setBorderRadius] = useState(() => {
    try {
      return Number(localStorage.getItem('arix-border-radius')) || 8
    } catch {
      return 8
    }
  })

  useEffect(() => {
    document.documentElement.style.setProperty('--arix-border-radius', `${borderRadius}px`)
    localStorage.setItem('arix-border-radius', String(borderRadius))
  }, [borderRadius])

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
        <CornerDownLeft size={14} /> Rounded Corners
      </h3>

      <div
        style={{
          padding: 16,
          background: 'var(--arix-bg-surface)',
          borderRadius: borderRadius,
          border: '1px solid var(--arix-border)',
          marginBottom: 12
        }}
      >
        <div style={{ fontSize: 11, color: '#fff', fontWeight: 600, marginBottom: 4 }}>Preview</div>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          This box demonstrates the current border radius setting
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={24}
        value={borderRadius}
        onChange={(e) => setBorderRadius(Number(e.target.value))}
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
        <span>Sharp (0px)</span>
        <span>{borderRadius}px</span>
        <span>Round (24px)</span>
      </div>

      <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
        {[0, 4, 8, 12, 16, 24].map((value) => (
          <button
            key={value}
            onClick={() => setBorderRadius(value)}
            style={{
              flex: 1,
              padding: '4px 8px',
              borderRadius: 3,
              fontSize: 9,
              cursor: 'pointer',
              background: borderRadius === value ? 'var(--arix-accent)' : 'transparent',
              border: '1px solid var(--arix-border)',
              color: borderRadius === value ? '#fff' : 'var(--arix-text-secondary)'
            }}
          >
            {value}px
          </button>
        ))}
      </div>
    </div>
  )
}
