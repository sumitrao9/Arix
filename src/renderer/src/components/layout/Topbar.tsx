import React, { useState, useRef, useEffect } from 'react'
import { useUIStore } from '../../stores/ui.store'
import { Search, Command, Pin, PinOff, RefreshCw, Terminal, Zap, ChevronDown } from 'lucide-react'
import {
  ZoomControls,
  ThemeToggle,
  FocusModeToggle,
  HighContrastToggle
} from '../shared/ZoomControls'
import { WorkspaceSwitcher } from '../../modules/premium/WorkspaceSwitcher'

// Distinct per-workspace identity colors — deliberately not accent tokens,
// since these need to stay visually distinguishable from one another and
// from the single user-chosen accent, regardless of theme.
/* eslint-disable no-restricted-syntax */
const WORKSPACES = [
  { id: '1', name: 'Default', color: '#3b82f6' },
  { id: '2', name: 'Sales', color: '#22c55e' },
  { id: '3', name: 'Data', color: '#a855f7' }
]
/* eslint-enable no-restricted-syntax */

const btnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--arix-text-secondary)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 32,
  height: 32,
  borderRadius: 'var(--arix-radius-sm)',
  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
}

export const Topbar: React.FC = () => {
  const { setCommandPaletteOpen, setThemeMode, setSpotlightOpen, activeModule } =
    useUIStore() as any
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

  // Context-aware command bar placeholder
  const getCommandPlaceholder = () => {
    switch (activeModule) {
      case 'home':
        return 'Search leads, run workflows, or type a command...'
      case 'browser':
        return 'Navigate, scrape, or search the web...'
      case 'leads':
        return 'Search leads, enrich, or send emails...'
      case 'automations':
        return 'Run workflows, check status, or create automation...'
      case 'campaigns':
        return 'Manage campaigns, sequences, or templates...'
      default:
        return 'Type a command or search...'
    }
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
      role="banner"
      style={
        {
          height: 52,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 16px',
          WebkitAppRegion: 'drag' as any,
          background: 'transparent',
          borderBottom: '1px solid var(--arix-border)',
          position: 'relative',
          gap: 12
        } as any
      }
    >
      {/* Workspace gradient identity bar */}
      <div
        className="arix-ws-bar"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, borderRadius: 0 }}
      />

      {/* Left: Workspace Switcher */}
      <div style={{ WebkitAppRegion: 'no-drag', flexShrink: 0 } as any}>
        <WorkspaceSwitcher workspaces={WORKSPACES} current="1" onSwitch={() => {}} />
      </div>

      {/* Center: Command Bar */}
      <div
        onClick={() => setCommandPaletteOpen(true)}
        style={
          {
            WebkitAppRegion: 'no-drag',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'var(--arix-surface)',
            padding: '8px 16px',
            borderRadius: 'var(--arix-radius)',
            border: '1px solid var(--arix-border)',
            flex: 1,
            maxWidth: 560,
            cursor: 'pointer',
            color: 'var(--arix-text-secondary)',
            transition: 'border-color 0.15s ease, background 0.15s ease'
          } as any
        }
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'var(--arix-border-strong)'
          e.currentTarget.style.background = 'var(--arix-elevated)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--arix-border)'
          e.currentTarget.style.background = 'var(--arix-surface)'
        }}
      >
        <Search size={16} style={{ opacity: 0.7, flexShrink: 0 }} />
        <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{getCommandPlaceholder()}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, opacity: 0.5, flexShrink: 0 }}>
          <Command size={12} />
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.05em' }}>K</span>
        </div>
      </div>

      {/* Right: Grouped Actions */}
      <div
        style={
          {
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            WebkitAppRegion: 'no-drag',
            flexShrink: 0
          } as any
        }
      >
        {/* Pin / Always on Top */}
        <button
          onClick={togglePin}
          title={pinned ? 'Unpin window' : 'Pin window on top'}
          className="arix-btn-press arix-hover-persist arix-hue-shift"
          style={{
            ...btnStyle,
            color: pinned ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-hover-strong)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          {pinned ? <Pin size={14} /> : <PinOff size={14} />}
        </button>

        {/* Spotlight Search trigger */}
        <button
          onClick={() => setSpotlightOpen(true)}
          title="Spotlight Search (Ctrl+Space)"
          className="arix-btn-press arix-hover-persist arix-hue-shift"
          style={btnStyle}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-hover-strong)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <Zap size={14} />
        </button>

        {/* Theme toggle */}
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <ThemeToggle theme={themeToggle} onThemeChange={handleThemeChange} />
        </div>

        {/* Quick Settings dropdown */}
        <div style={{ position: 'relative' }} ref={quickSettingsRef}>
          <button
            onClick={() => setQuickSettingsOpen(!quickSettingsOpen)}
            title="Quick Settings"
            className="arix-btn-press arix-hover-persist arix-hue-shift"
            style={btnStyle}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-hover-strong)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <ChevronDown
              size={14}
              style={{
                transform: quickSettingsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            />
          </button>

          {quickSettingsOpen && (
            <div
              className="arix-glass-strong"
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                zIndex: 100,
                borderRadius: 'var(--arix-radius)',
                boxShadow: 'var(--arix-shadow-lg)',
                padding: 8,
                minWidth: 200,
                display: 'flex',
                flexDirection: 'column',
                gap: 4
              }}
            >
              <button
                onClick={handleHmr}
                title="Reload renderer (HMR)"
                className="arix-btn-press arix-hover-persist arix-hue-shift"
                style={{
                  ...btnStyle,
                  justifyContent: 'flex-start',
                  gap: 6,
                  padding: '6px 10px',
                  width: 'auto'
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = 'var(--arix-hover-strong)')
                }
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <RefreshCw size={14} />
                <span style={{ fontSize: 12, fontWeight: 500 }}>Reload</span>
              </button>

              <button
                onClick={async () =>
                  await window.electron?.ipcRenderer.invoke('window:toggleDevTools')
                }
                title="Toggle Developer Console"
                className="arix-btn-press arix-hover-persist arix-hue-shift"
                style={{
                  ...btnStyle,
                  justifyContent: 'flex-start',
                  gap: 6,
                  padding: '6px 10px',
                  width: 'auto'
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = 'var(--arix-hover-strong)')
                }
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <Terminal size={14} />
                <span style={{ fontSize: 12, fontWeight: 500 }}>Dev Tools</span>
              </button>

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

              <ZoomControls
                onZoomIn={() => setZoomLevel((z) => Math.min(200, z + 10))}
                onZoomOut={() => setZoomLevel((z) => Math.max(50, z - 10))}
                onReset={() => setZoomLevel(100)}
                zoomLevel={zoomLevel}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
