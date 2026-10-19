import React, { useState } from 'react'
import { Image, Save, RotateCcw, Upload, Trash2 } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

export const CustomWallpapers: React.FC = () => {
  const [wallpapers, setWallpapers] = useState<
    { id: string; name: string; url: string; type: 'gradient' | 'image' | 'color' }[]
  >([
    { id: 'default-dark', name: 'Default Dark', url: '', type: 'gradient' },
    { id: 'dark-navy', name: 'Dark Navy', url: '', type: 'gradient' },
    { id: 'midnight', name: 'Midnight', url: '', type: 'gradient' },
    { id: 'carbon', name: 'Carbon', url: '', type: 'color' },
    { id: 'custom', name: 'Custom', url: '', type: 'image' }
  ])
  const [selectedWallpaper, setSelectedWallpaper] = useState('default-dark')
  const [customUrl, setCustomUrl] = useState('')

  const handleApply = (id: string) => {
    setSelectedWallpaper(id)
    const wallpaper = wallpapers.find((w) => w.id === id)
    if (wallpaper) {
      if (wallpaper.type === 'gradient') {
        // eslint-disable-next-line no-restricted-syntax -- this sets the literal wallpaper preset value onto the CSS token itself, not a token consumer
        document.documentElement.style.setProperty('--arix-bg', '#050507')
        document.documentElement.style.setProperty('--arix-bg-surface', 'rgba(14, 14, 18, 0.7)')
      } else if (wallpaper.type === 'color') {
        // eslint-disable-next-line no-restricted-syntax -- this sets the literal wallpaper preset value onto the CSS token itself, not a token consumer
        document.documentElement.style.setProperty('--arix-bg', '#0a0a0a')
        document.documentElement.style.setProperty('--arix-bg-surface', 'rgba(20, 20, 20, 0.9)')
      } else if (wallpaper.type === 'image' && wallpaper.url) {
        document.documentElement.style.setProperty('--arix-bg', `url(${wallpaper.url})`)
        document.documentElement.style.setProperty('--arix-bg-surface', 'rgba(14, 14, 18, 0.85)')
      }
    }
  }

  const handleAddCustom = () => {
    if (!customUrl.trim()) return
    const newWallpaper = {
      id: `custom-${Date.now()}`,
      name: 'Custom Wallpaper',
      url: customUrl.trim(),
      type: 'image' as const
    }
    setWallpapers([...wallpapers, newWallpaper])
    setCustomUrl('')
    handleApply(newWallpaper.id)
  }

  const handleRemove = (id: string) => {
    setWallpapers(wallpapers.filter((w) => w.id !== id))
  }

  return (
    <div style={{ padding: 12 }}>
      <h3
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Image size={14} /> Custom Wallpapers
      </h3>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
          gap: 6
        }}
      >
        {wallpapers.map((wp) => (
          <div
            key={wp.id}
            onClick={() => handleApply(wp.id)}
            style={{
              padding: 8,
              borderRadius: 6,
              cursor: 'pointer',
              background: 'var(--arix-bg-surface)',
              border: `2px solid ${selectedWallpaper === wp.id ? 'var(--arix-accent)' : 'var(--arix-border)'}`,
              transition: 'border-color 0.2s'
            }}
          >
            <div
              style={{
                height: 40,
                borderRadius: 4,
                marginBottom: 6,
                background:
                  wp.type === 'gradient'
                    ? 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%)'
                    : wp.type === 'color'
                      ? // eslint-disable-next-line no-restricted-syntax -- literal preview swatch color for the "color" wallpaper preset
                        '#0a0a0a'
                      : wp.url
                        ? `url(${wp.url}) center/cover`
                        : 'var(--arix-bg-hover)'
              }}
            />
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--arix-text-primary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {wp.name}
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 4
              }}
            >
              <span style={{ fontSize: 8, color: 'var(--arix-text-secondary)' }}>{wp.type}</span>
              {wp.type === 'image' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemove(wp.id)
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  <Trash2 size={8} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
        <input
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          placeholder="Paste image URL..."
          style={{
            flex: 1,
            padding: '6px 10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            color: 'var(--arix-text-primary)',
            fontSize: 10,
            outline: 'none'
          }}
        />
        <button
          onClick={handleAddCustom}
          style={{
            padding: '6px 10px',
            borderRadius: 4,
            fontSize: 10,
            cursor: 'pointer',
            background: 'rgba(59,130,238,0.15)',
            border: '1px solid rgba(59,130,238,0.3)',
            color: 'var(--arix-info)',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Upload size={10} /> Add
        </button>
      </div>
    </div>
  )
}
