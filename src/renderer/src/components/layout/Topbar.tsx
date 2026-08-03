import React, { useState, useRef, useEffect } from 'react'
import { useUIStore } from '../../stores/ui.store'
import {
  Search,
  Command,
  Pin,
  PinOff,
  RefreshCw,
  Terminal,
  Zap,
  ChevronDown,
  Sparkles
} from 'lucide-react'
import {
  ZoomControls,
  ThemeToggle,
  FocusModeToggle,
  HighContrastToggle
} from '../shared/ZoomControls'
import { WorkspaceSwitcher } from '../../modules/premium/WorkspaceSwitcher'

const WORKSPACES = [
  { id: '1', name: 'Default', color: '#3b82f6' },
  { id: '2', name: 'Sales', color: '#22c55e' },
  { id: '3', name: 'Data', color: '#a855f7' }
]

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
  const { setCommandPaletteOpen, setThemeMode, setSpotlightOpen } = useUIStore() as any
  const [pinned, setPinned] = useState(false)
  const [themeToggle, setThemeToggle] = useState<'dark' | 'light' | 'auto'>('dark')
  const [focusActive, setFocusActive] = useState(false)
  const [highContrast, setHighContrast] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(100)
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false)
  const quickSettingsRef = useRef<HTMLDivElement>(null)

  const handleThemeChange = (next: 'dark' | 'light' | 'auto') => {
    setThemeToggle(next)
    setThemeMode(next === 'auto' ? 'opera-gx' : next)
  }

  const togglePin = async () => {
    const next = !pinned
    setPinned(next)
    await window.electron?.ipcRenderer.invoke('window:alwaysOnTop', next)
  }

  const handleHmr = () => {
    window.location.reload()
  }

  // Close quick settings dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (quickSettingsRef.current && !quickSettingsRef.current.contains(e.target as Node)) {
        setQuickSettingsOpen(false)
      }
    }
    if (quickSettingsOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [quickSettingsOpen])

  return (
    <div
      style={
        {
          height: 52,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 24px',
          WebkitAppRegion: 'drag' as any,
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

      {/* Right side: Pin + Spotlight + Theme + Workspace Switcher */}
      <div
        style={
          {
            position: 'absolute',
            right: 144,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            WebkitAppRegion: 'no-drag'
          } as any
        }
      >
        {/* Pin / Always on Top */}
        <button
          onClick={togglePin}
          title={pinned ? 'Unpin window' : 'Pin window on top'}
          style={{
            ...btnStyle,
            color: pinned ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
          onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          {pinned ? <Pin size={14} /> : <PinOff size={14} />}
        </button>

        {/* Spotlight Search trigger */}
        <button
          onClick={() => setSpotlightOpen(true)}
          title="Spotlight Search (Ctrl+Space)"
          style={btnStyle}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
          onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <Zap size={14} />
        </button>

        {/* Theme toggle */}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <ThemeToggle theme={themeToggle} onThemeChange={handleThemeChange} />
        </div>

        {/* Quick Settings dropdown — consolidates dev tools, reload, zoom, focus, high contrast */}
        <div style={{ position: 'relative' }} ref={quickSettingsRef}>
          <button
            onClick={() => setQuickSettingsOpen(!quickSettingsOpen)}
            title="Quick Settings"
            style={btnStyle}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
            onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <ChevronDown
              size={14}
              style={{
                transform: quickSettingsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s'
              }}
            />
          </button>

          {quickSettingsOpen && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                zIndex: 100,
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 8,
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                padding: 8,
                minWidth: 180,
                display: 'flex',
                flexDirection: 'column',
                gap: 4
              }}
            >
              {/* Reload */}
              <button
                onClick={handleHmr}
                title="Reload renderer (HMR)"
                style={{
                  ...btnStyle,
                  justifyContent: 'flex-start',
                  gap: 6,
                  padding: '6px 10px',
                  width: 'auto'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
                onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <RefreshCw size={14} />
                <span style={{ fontSize: 12, fontWeight: 500 }}>Reload</span>
              </button>

              {/* DevTools */}
              <button
                onClick={async () =>
                  await window.electron?.ipcRenderer.invoke('window:toggleDevTools')
                }
                title="Toggle Developer Console"
                style={{
                  ...btnStyle,
                  justifyContent: 'flex-start',
                  gap: 6,
                  padding: '6px 10px',
                  width: 'auto'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
                onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <Terminal size={14} />
                <span style={{ fontSize: 12, fontWeight: 500 }}>Dev Tools</span>
              </button>

              {/* Focus Mode */}
              <FocusModeToggle
                isActive={focusActive}
                onToggle={(active) => {
                  setFocusActive(active)
                  document.documentElement.setAttribute(
                    'data-focus-mode',
                    active ? 'true' : 'false'
                  )
                }}
              />

              {/* High Contrast */}
              <HighContrastToggle
                isEnabled={highContrast}
                onToggle={(enabled) => {
                  setHighContrast(enabled)
                  document.documentElement.setAttribute(
                    'data-high-contrast',
                    enabled ? 'true' : 'false'
                  )
                }}
              />

              {/* Zoom Controls */}
              <ZoomControls
                onZoomIn={() => setZoomLevel((z) => Math.min(200, z + 10))}
                onZoomOut={() => setZoomLevel((z) => Math.max(50, z - 10))}
                onReset={() => setZoomLevel(100)}
                zoomLevel={zoomLevel}
              />

              {/* AI Quick Action */}
              <button
                onClick={() => {
                  setCommandPaletteOpen(true)
                  setQuickSettingsOpen(false)
                }}
                title="Command Palette"
                style={{
                  ...btnStyle,
                  justifyContent: 'flex-start',
                  gap: 6,
                  padding: '6px 10px',
                  width: 'auto'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
                onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <Sparkles size={14} />
                <span style={{ fontSize: 12, fontWeight: 500 }}>Command Palette</span>
              </button>
            </div>
          )}
        </div>

        {/* Workspace switcher */}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <WorkspaceSwitcher workspaces={WORKSPACES} current="1" onSwitch={() => {}} />
        </div>
      </div>
    </div>
  )
}
