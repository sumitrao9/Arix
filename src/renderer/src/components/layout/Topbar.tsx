import React, { useState } from 'react'
import { useUIStore } from '../../stores/ui.store'
import { Search, Command, Pin, PinOff, RefreshCw, Terminal } from 'lucide-react'

const btnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--arix-text-secondary)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 28,
  height: 28,
  borderRadius: 6,
  transition: 'all 0.15s ease'
}

export const Topbar: React.FC = () => {
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen)
  const [pinned, setPinned] = useState(false)

  const togglePin = async () => {
    const next = !pinned
    setPinned(next)
    await window.electron?.ipcRenderer.invoke('window:alwaysOnTop', next)
  }

  const handleHmr = () => {
    window.location.reload()
  }

  return (
    <div
      style={
        {
          height: 52,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 24px',
          WebkitAppRegion: 'drag',
          background: 'transparent',
          borderBottom: '1px solid var(--arix-border)',
          position: 'relative'
        } as any
      }
    >
      {/* Central Command Bar */}
      <div
        onClick={() => setCommandPaletteOpen(true)}
        style={
          {
            WebkitAppRegion: 'no-drag',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'var(--arix-bg-elevated)',
            padding: '8px 16px',
            borderRadius: 8,
            border: '1px solid var(--arix-border)',
            width: 480,
            cursor: 'pointer',
            color: 'var(--arix-text-secondary)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            transition: 'all 0.2s ease',
            backdropFilter: 'blur(12px)'
          } as any
        }
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--arix-bg-hover)'
          e.currentTarget.style.borderColor = 'var(--arix-border-hover)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'var(--arix-bg-elevated)'
          e.currentTarget.style.borderColor = 'var(--arix-border)'
        }}
      >
        <Search size={16} />
        <span style={{ flex: 1, fontSize: 13 }}>Search Arix or type a command...</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, opacity: 0.5 }}>
          <Command size={14} />
          <span style={{ fontSize: 12, fontWeight: 500 }}>K</span>
        </div>
      </div>

      {/* Right controls: HMR reload | Pin (Shifted to clear native Windows controls overlay) */}
      <div
        style={
          {
            position: 'absolute',
            right: 144, // Offset by 144px to perfectly clear native Windows minimize/maximize/close buttons
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            WebkitAppRegion: 'no-drag' as any
          } as any
        }
      >
        {/* Toggle Developer Console */}
        <button
          onClick={async () => await window.electron?.ipcRenderer.invoke('window:toggleDevTools')}
          title="Toggle Developer Console"
          style={btnStyle}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <Terminal size={14} />
        </button>

        {/* HMR / Reload */}
        <button
          onClick={handleHmr}
          title="Reload renderer (HMR)"
          style={btnStyle}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <RefreshCw size={14} />
        </button>

        {/* Pin / Always on Top */}
        <button
          onClick={togglePin}
          title={pinned ? 'Unpin window' : 'Pin window on top'}
          style={{
            ...btnStyle,
            color: pinned ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          {pinned ? <Pin size={14} /> : <PinOff size={14} />}
        </button>
      </div>
    </div>
  )
}
