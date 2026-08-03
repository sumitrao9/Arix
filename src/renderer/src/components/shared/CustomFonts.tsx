import React, { useState, useEffect } from 'react'
import { Type, Save, RotateCcw } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface FontOption {
  id: string
  name: string
  family: string
  category: 'UI' | 'Code' | 'Display'
}

const UI_FONTS: FontOption[] = [
  { id: 'inter', name: 'Inter', family: "'Inter', sans-serif", category: 'UI' },
  { id: 'sf-pro', name: 'SF Pro', family: "'SF Pro Display', sans-serif", category: 'UI' },
  { id: 'roboto', name: 'Roboto', family: "'Roboto', sans-serif", category: 'UI' },
  { id: 'poppins', name: 'Poppins', family: "'Poppins', sans-serif", category: 'UI' },
  { id: 'nunito', name: 'Nunito', family: "'Nunito', sans-serif", category: 'UI' },
  { id: 'dm-sans', name: 'DM Sans', family: "'DM Sans', sans-serif", category: 'UI' },
  {
    id: 'plus-jakarta',
    name: 'Plus Jakarta Sans',
    family: "'Plus Jakarta Sans', sans-serif",
    category: 'UI'
  },
  { id: 'manrope', name: 'Manrope', family: "'Manrope', sans-serif", category: 'UI' }
]

const CODE_FONTS: FontOption[] = [
  { id: 'fira-code', name: 'Fira Code', family: "'Fira Code', monospace", category: 'Code' },
  {
    id: 'jetbrains-mono',
    name: 'JetBrains Mono',
    family: "'JetBrains Mono', monospace",
    category: 'Code'
  },
  { id: 'sf-mono', name: 'SF Mono', family: "'SF Mono', monospace", category: 'Code' },
  {
    id: 'cascadia-code',
    name: 'Cascadia Code',
    family: "'Cascadia Code', monospace",
    category: 'Code'
  },
  {
    id: 'source-code-pro',
    name: 'Source Code Pro',
    family: "'Source Code Pro', monospace",
    category: 'Code'
  },
  { id: 'hack', name: 'Hack', family: "'Hack', monospace", category: 'Code' },
  { id: 'ubuntu-mono', name: 'Ubuntu Mono', family: "'Ubuntu Mono', monospace", category: 'Code' },
  { id: 'consolas', name: 'Consolas', family: 'Consolas, monospace', category: 'Code' }
]

export const CustomFonts: React.FC = () => {
  const { codeFont, setCodeFont, fontSize, setFontSize } = useUIStore()
  const [activeTab, setActiveTab] = useState<'UI' | 'Code'>('UI')

  const fonts = activeTab === 'UI' ? UI_FONTS : CODE_FONTS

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
        <Type size={14} /> Custom Fonts
      </h3>

      <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
        {(['UI', 'Code'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '4px 10px',
              borderRadius: 4,
              fontSize: 10,
              cursor: 'pointer',
              background: activeTab === tab ? 'rgba(59,130,238,0.15)' : 'transparent',
              color: activeTab === tab ? '#fff' : 'var(--arix-text-secondary)',
              border: '1px solid var(--arix-border)'
            }}
          >
            {tab} Fonts
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
          gap: 6
        }}
      >
        {fonts.map((font) => (
          <div
            key={font.id}
            onClick={() => {
              if (activeTab === 'Code') setCodeFont(font.id as any)
            }}
            style={{
              padding: '8px 10px',
              borderRadius: 6,
              cursor: 'pointer',
              background:
                activeTab === 'Code' && codeFont === font.id
                  ? 'rgba(59,130,238,0.15)'
                  : 'var(--arix-bg-surface)',
              border: `1px solid ${activeTab === 'Code' && codeFont === font.id ? 'var(--arix-accent)' : 'var(--arix-border)'}`,
              transition: 'all 0.15s'
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: '#fff', marginBottom: 2 }}>
              {font.name}
            </div>
            <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>{font.category}</div>
            <div
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                fontFamily: font.family,
                marginTop: 4
              }}
            >
              Aa Bb Cc
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 16,
          padding: 12,
          background: 'var(--arix-bg-surface)',
          borderRadius: 6,
          border: '1px solid var(--arix-border)'
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 600, color: '#fff', marginBottom: 8 }}>
          Font Size
        </div>
        <input
          type="range"
          min={11}
          max={20}
          value={fontSize}
          onChange={(e) => setFontSize(Number(e.target.value))}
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
          <span>11px</span>
          <span>{fontSize}px</span>
          <span>20px</span>
        </div>
      </div>
    </div>
  )
}
