import React, { useState } from 'react'
import { Palette, Sun, Moon, Monitor, Contrast, Sparkles, Save, RotateCcw } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface ThemeOption {
  id: string
  name: string
  description: string
  preview: string
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dark',
    name: 'Dark',
    description: 'Classic dark theme',
    preview: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%)'
  },
  {
    id: 'light',
    name: 'Light',
    description: 'Clean light theme',
    preview: 'linear-gradient(135deg, #f5f5f5 0%, #e0e7ff 100%)'
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    description: 'Maximum contrast for accessibility',
    preview: 'linear-gradient(135deg, #000000 0%, #ffffff 100%)'
  },
  {
    id: 'opera-gx',
    name: 'Opera GX',
    description: 'Dark theme with accent highlights',
    preview: 'linear-gradient(135deg, #0c0c1a 0%, #1a0a2e 100%)'
  },
  {
    id: 'glassmorphism',
    name: 'Glassmorphism',
    description: 'Frosted glass effect',
    preview: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)'
  },
  {
    id: 'neon-cyberpunk',
    name: 'Neon Cyberpunk',
    description: 'Bright neon accents on dark',
    preview: 'linear-gradient(135deg, #0a0a0a 0%, #ff00ff 100%)'
  },
  {
    id: 'nordic',
    name: 'Nordic',
    description: 'Cool blue-gray tones',
    preview: 'linear-gradient(135deg, #2e3440 0%, #8fbcbb 100%)'
  },
  {
    id: 'arctic-light',
    name: 'Arctic Light',
    description: 'Cool light theme',
    preview: 'linear-gradient(135deg, #e8f4f8 0%, #c8e6f0 100%)'
  }
]

export const ThemeMarketplace: React.FC = () => {
  const { themeMode, setThemeMode } = useUIStore()
  const [installed, setInstalled] = useState<string[]>([
    'dark',
    'light',
    'high-contrast',
    'opera-gx'
  ])
  const [searchQuery, setSearchQuery] = useState('')

  const filtered = THEME_OPTIONS.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const toggleInstall = (id: string) => {
    if (installed.includes(id)) {
      setInstalled(installed.filter((i) => i !== id))
    } else {
      setInstalled([...installed, id])
    }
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
        <Palette size={14} /> Theme Marketplace
      </h3>

      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search themes..."
        style={{
          width: '100%',
          padding: '6px 10px',
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid var(--arix-border)',
          borderRadius: 4,
          color: 'var(--arix-text-primary)',
          fontSize: 11,
          outline: 'none',
          marginBottom: 12
        }}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
          gap: 8
        }}
      >
        {filtered.map((theme) => {
          const isInstalled = installed.includes(theme.id)
          const isActive = themeMode === theme.id
          return (
            <div
              key={theme.id}
              style={{
                borderRadius: 8,
                overflow: 'hidden',
                border: isActive ? '2px solid var(--arix-accent)' : '1px solid var(--arix-border)',
                background: 'var(--arix-bg-surface)',
                cursor: 'pointer',
                transition: 'border-color 0.2s'
              }}
            >
              <div
                style={{
                  height: 60,
                  background: theme.preview,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {isActive && (
                  <span
                    style={{
                      fontSize: 9,
                      background: 'rgba(0,0,0,0.6)',
                      padding: '2px 6px',
                      borderRadius: 3,
                      color: 'var(--arix-text-primary)'
                    }}
                  >
                    Active
                  </span>
                )}
              </div>
              <div style={{ padding: 8 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--arix-text-primary)',
                    marginBottom: 2
                  }}
                >
                  {theme.name}
                </div>
                <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)', marginBottom: 6 }}>
                  {theme.description}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    onClick={() => {
                      setThemeMode(theme.id as any)
                      toggleInstall(theme.id)
                    }}
                    style={{
                      flex: 1,
                      padding: '3px 6px',
                      borderRadius: 3,
                      fontSize: 9,
                      cursor: 'pointer',
                      background: isActive ? 'var(--arix-accent)' : 'rgba(59,130,238,0.15)',
                      border: 'none',
                      color: isActive ? 'var(--arix-on-accent)' : 'var(--arix-info)'
                    }}
                  >
                    {isActive ? 'Active' : 'Apply'}
                  </button>
                  <button
                    onClick={() => toggleInstall(theme.id)}
                    style={{
                      padding: '3px 6px',
                      borderRadius: 3,
                      fontSize: 9,
                      cursor: 'pointer',
                      background: isInstalled ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)',
                      border: 'none',
                      color: isInstalled ? 'var(--arix-danger)' : 'var(--arix-success)'
                    }}
                  >
                    {isInstalled ? 'Installed' : 'Install'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
