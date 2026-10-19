import React from 'react'

interface FileColorsProps {
  colors: Record<string, string>
  onSelect: (path: string, color: string) => void
  onClear: (path: string) => void
}

/* eslint-disable no-restricted-syntax -- fixed multi-hue file-tag color picker palette (Finder-style), needs many distinct non-accent hues */
const COLOR_OPTIONS = [
  '#0a84ff',
  '#a855f7',
  '#ec4899',
  'var(--arix-success)',
  'var(--arix-warning)',
  '#06b6d4',
  'var(--arix-danger)',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
  '#6b7280',
  '#ffffff'
]
/* eslint-enable no-restricted-syntax */

export const FileColors: React.FC<FileColorsProps> = ({ colors, onSelect, onClear }) => {
  return (
    <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--arix-border)' }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          color: 'var(--arix-text-secondary)',
          marginBottom: 6,
          textTransform: 'uppercase',
          letterSpacing: 0.5
        }}
      >
        File Colors
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {COLOR_OPTIONS.map((color) => (
          <button
            key={color}
            onClick={() => onSelect('', color)}
            style={{
              width: 16,
              height: 16,
              borderRadius: '50%',
              background: color,
              border: '2px solid transparent',
              cursor: 'pointer',
              padding: 0,
              transition: 'border-color 0.15s'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.5)')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'transparent')}
          />
        ))}
        <button
          onClick={() => onClear('')}
          style={{
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            cursor: 'pointer',
            fontSize: 8,
            color: 'var(--arix-text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          X
        </button>
      </div>
    </div>
  )
}
