import React from 'react'
import { Layers, Save, RotateCcw } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

type DensityMode = 'compact' | 'cozy' | 'comfortable' | 'spacious'

const DENSITY_OPTIONS: {
  id: DensityMode
  label: string
  description: string
  fontSize: number
  padding: number
  gap: number
}[] = [
  {
    id: 'compact',
    label: 'Compact',
    description: 'Dense, information-rich layout',
    fontSize: 11,
    padding: 4,
    gap: 2
  },
  {
    id: 'cozy',
    label: 'Cozy',
    description: 'Balanced spacing for comfort',
    fontSize: 13,
    padding: 6,
    gap: 4
  },
  {
    id: 'comfortable',
    label: 'Comfortable',
    description: 'Default comfortable spacing',
    fontSize: 14,
    padding: 8,
    gap: 6
  },
  {
    id: 'spacious',
    label: 'Spacious',
    description: 'Generous spacing for readability',
    fontSize: 15,
    padding: 10,
    gap: 8
  }
]

export const DensityControls: React.FC = () => {
  const { spacingMode, setSpacingMode, fontScale, setFontScale } = useUIStore()

  const applyDensity = (density: DensityMode) => {
    const option = DENSITY_OPTIONS.find((o) => o.id === density)
    if (option) {
      setSpacingMode(density)
      if (density === 'compact') setFontScale('sm')
      else if (density === 'cozy') setFontScale('md')
      else if (density === 'comfortable') setFontScale('md')
      else if (density === 'spacious') setFontScale('lg')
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
        <Layers size={14} /> Density Controls
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
        {DENSITY_OPTIONS.map((option) => (
          <div
            key={option.id}
            onClick={() => applyDensity(option.id)}
            style={{
              padding: 12,
              borderRadius: 6,
              cursor: 'pointer',
              background:
                spacingMode === option.id ? 'rgba(59,130,238,0.15)' : 'var(--arix-bg-surface)',
              border: `2px solid ${spacingMode === option.id ? 'var(--arix-accent)' : 'var(--arix-border)'}`,
              transition: 'all 0.2s'
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: '#fff', marginBottom: 2 }}>
              {option.label}
            </div>
            <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)', marginBottom: 8 }}>
              {option.description}
            </div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: 8 + i * 2,
                    height: 8 + i * 2,
                    borderRadius: '50%',
                    background:
                      spacingMode === option.id ? 'var(--arix-accent)' : 'var(--arix-border)',
                    transition: 'all 0.2s'
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
