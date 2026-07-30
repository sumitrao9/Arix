import React, { useState } from 'react'
import { useUIStore } from '../../stores/ui.store'
import { ipc } from '../../lib/ipc'
import { TwitterPicker } from 'react-color'
import { Palette, Database, LayoutGrid, ShieldAlert, Cpu } from 'lucide-react'

const RULES = [
  { id: 'website-missing', desc: 'No website detected', tag: 'No Website', priority: 'C' },
  { id: 'website-present', desc: 'Has a website', tag: 'Has Website', priority: 'B' },
  { id: 'phone-missing', desc: 'No phone number', tag: 'No Phone', priority: 'B' },
  { id: 'low-reviews', desc: 'Less than 20 reviews', tag: 'Low Reviews', priority: 'A' },
  { id: 'high-reviews', desc: '150+ reviews', tag: 'High Reviews', priority: 'B' },
  { id: 'no-email', desc: 'No email found', tag: 'No Email Found', priority: 'C' },
  { id: 'no-ssl', desc: 'Website missing SSL', tag: 'No SSL', priority: 'A' }
]

export const SettingsPanel: React.FC = () => {
  const { themeMode, setThemeMode, accentColor, setAccentColor, fontSize, setFontSize } =
    useUIStore()
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [activeTab, setActiveTab] = useState<'general' | 'rules'>('general')

  const handleLoadExtension = async () => {
    const res = await ipc.loadExtension()
    if (res?.success) {
      alert(`Extension loaded: ${res.name}`)
    } else if (res?.error) {
      alert(`Error loading extension: ${res.error}`)
    }
  }

  return (
    <div
      style={{
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 20,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)',
        background: 'linear-gradient(to bottom, #110e25 0%, #0d0a1b 100%)',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '-0.5px',
              background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Settings & Rules Engine
          </h2>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            Configure workspace parameters, customize themes, and manage database maintenance
            options
          </span>
        </div>

        {/* Tab Selection */}
        <div
          style={{
            display: 'flex',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 8,
            overflow: 'hidden',
            background: 'rgba(30, 26, 47, 0.6)',
            padding: 2
          }}
        >
          <button
            onClick={() => setActiveTab('general')}
            style={{
              padding: '6px 14px',
              background: activeTab === 'general' ? 'var(--arix-accent)' : 'transparent',
              border: 'none',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12
            }}
          >
            <Palette size={14} /> General & Maintenance
          </button>
          <button
            onClick={() => setActiveTab('rules')}
            style={{
              padding: '6px 14px',
              background: activeTab === 'rules' ? 'var(--arix-accent)' : 'transparent',
              border: 'none',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12
            }}
          >
            <Cpu size={14} /> Deterministic Rules
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        {activeTab === 'general' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* Appearance Card */}
            <div
              style={{
                background: 'rgba(30, 26, 47, 0.4)',
                backdropFilter: 'blur(16px)',
                borderRadius: 12,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 16
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <Palette size={16} color="var(--arix-accent)" /> Appearance Preferences
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <label style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                    Theme Style Mode
                  </label>
                  <select
                    value={themeMode}
                    onChange={(e) => setThemeMode(e.target.value as any)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 12,
                      outline: 'none'
                    }}
                  >
                    <option value="dark">Dark Theme</option>
                    <option value="light">Light Theme</option>
                  </select>
                </div>

                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <label style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                    Accent Highlight Color
                  </label>
                  <div style={{ position: 'relative' }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 6,
                        background: accentColor,
                        cursor: 'pointer',
                        border: '1px solid rgba(255,255,255,0.1)'
                      }}
                      onClick={() => setShowColorPicker(!showColorPicker)}
                    />
                    {showColorPicker && (
                      <div style={{ position: 'absolute', zIndex: 10, right: 0, marginTop: 8 }}>
                        <div
                          style={{ position: 'fixed', top: 0, right: 0, bottom: 0, left: 0 }}
                          onClick={() => setShowColorPicker(false)}
                        />
                        <TwitterPicker
                          color={accentColor}
                          onChange={(c) => setAccentColor(c.hex)}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <label style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                    Font Size Scale
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="range"
                      min="12"
                      max="20"
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      style={{ cursor: 'pointer', accentColor: 'var(--arix-accent)' }}
                    />
                    <span style={{ fontSize: 12, color: '#fff', width: 30, textAlign: 'right' }}>
                      {fontSize}px
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Maintenance and Extensions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div
                style={{
                  background: 'rgba(30, 26, 47, 0.4)',
                  backdropFilter: 'blur(16px)',
                  borderRadius: 12,
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: 14,
                    fontWeight: 600,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <Database size={16} color="var(--arix-accent)" /> Database Maintenance
                </h3>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    onClick={async () => {
                      // @ts-ignore
                      const res = await window.electron?.ipcRenderer.invoke('db:backup')
                      if (res?.success) alert(`Backup created successfully at:\n${res.path}`)
                      else alert(`Backup failed: ${res?.error}`)
                    }}
                    style={{
                      flex: 1,
                      padding: '10px',
                      background: 'rgba(255,255,255,0.04)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    Backup Database
                  </button>
                  <button
                    onClick={async () => {
                      if (
                        confirm(
                          'Are you sure you want to restore the database? This will overwrite your current database with the latest backup.'
                        )
                      ) {
                        // @ts-ignore
                        const res = await window.electron?.ipcRenderer.invoke('db:restore')
                        if (res?.success)
                          alert('Database restored successfully! Please restart Arix.')
                        else alert(`Restore failed: ${res?.error}`)
                      }
                    }}
                    style={{
                      flex: 1,
                      padding: '10px',
                      background: 'rgba(239,68,68,0.1)',
                      color: '#ef4444',
                      border: '1px solid rgba(239,68,68,0.2)',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    Restore Database
                  </button>
                </div>
              </div>

              <div
                style={{
                  background: 'rgba(30, 26, 47, 0.4)',
                  backdropFilter: 'blur(16px)',
                  borderRadius: 12,
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: 14,
                    fontWeight: 600,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <LayoutGrid size={16} color="var(--arix-accent)" /> Extensions Developer
                </h3>
                <button
                  onClick={handleLoadExtension}
                  style={{
                    padding: '10px',
                    background: 'var(--arix-accent)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600
                  }}
                >
                  Load Unpacked Extension
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              background: 'rgba(30, 26, 47, 0.4)',
              backdropFilter: 'blur(16px)',
              borderRadius: 12,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              padding: 20
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <ShieldAlert size={16} color="var(--arix-accent)" /> Active Rules Engine
              </h3>
              <span
                style={{
                  fontSize: 10,
                  padding: '2px 8px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.06)',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                System-managed (Read-Only)
              </span>
            </div>

            <p
              style={{
                margin: 0,
                fontSize: 12,
                color: 'var(--arix-text-secondary)',
                lineHeight: 1.5
              }}
            >
              Deterministic scoring criteria mapped to lead characteristics to assign A/B/C Priority
              scores during enrichment syncs.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
              {RULES.map((rule) => (
                <div
                  key={rule.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 12,
                    borderRadius: 8,
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: 'rgba(255,255,255,0.06)',
                        color: '#fff'
                      }}
                    >
                      {rule.tag}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                      {rule.desc}
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background:
                        rule.priority === 'A'
                          ? 'rgba(239,68,68,0.15)'
                          : rule.priority === 'B'
                            ? 'rgba(245,158,11,0.15)'
                            : 'rgba(59,130,246,0.15)',
                      color:
                        rule.priority === 'A'
                          ? '#ef4444'
                          : rule.priority === 'B'
                            ? '#f59e0b'
                            : '#3b82f6'
                    }}
                  >
                    Priority {rule.priority}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
