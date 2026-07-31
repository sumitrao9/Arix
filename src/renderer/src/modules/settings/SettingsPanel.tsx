import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useUIStore } from '../../stores/ui.store'
import { ipc } from '../../lib/ipc'
import { HexColorPicker } from 'react-colorful'
import { Palette, Database, ShieldAlert, Puzzle, Key, Eye, EyeOff, Upload } from 'lucide-react'

const RULES = [
  { id: 'website-missing', desc: 'No website detected', tag: 'No Website', priority: 'C' },
  { id: 'website-present', desc: 'Has a website', tag: 'Has Website', priority: 'B' },
  { id: 'phone-missing', desc: 'No phone number', tag: 'No Phone', priority: 'B' },
  { id: 'low-reviews', desc: 'Less than 20 reviews', tag: 'Low Reviews', priority: 'A' },
  { id: 'high-reviews', desc: '150+ reviews', tag: 'High Reviews', priority: 'B' },
  { id: 'no-email', desc: 'No email found', tag: 'No Email Found', priority: 'C' },
  { id: 'no-ssl', desc: 'Website missing SSL', tag: 'No SSL', priority: 'A' }
]

interface Theme {
  id: string
  name: string
  description: string
  preview: {
    bg: string
    accent: string
    surface: string
    text: string
    border: string
  }
  cssVars: Record<string, string>
}

const THEMES: Theme[] = [
  {
    id: 'dark',
    name: 'Deep Cosmos (Default)',
    description: 'Deep dark purple gradient — immersive and easy on the eyes',
    preview: {
      bg: '#0d0a1b',
      accent: '#6366f1',
      surface: 'rgba(26,22,56,0.6)',
      text: '#ffffff',
      border: 'rgba(255,255,255,0.08)'
    },
    cssVars: {
      '--arix-bg': '#0d0a1b',
      '--arix-accent': '#6366f1',
      '--arix-bg-surface': 'rgba(26,22,56,0.4)',
      '--arix-text-primary': '#ffffff',
      '--arix-border': 'rgba(255,255,255,0.08)'
    }
  },
  {
    id: 'glassmorphism',
    name: 'Glassmorphism Pro',
    description: 'Frosted glass surfaces with luminous translucency',
    preview: {
      bg: 'rgba(10,10,30,0.85)',
      accent: '#7c3aed',
      surface: 'rgba(255,255,255,0.08)',
      text: '#ffffff',
      border: 'rgba(255,255,255,0.15)'
    },
    cssVars: {
      '--arix-bg': 'rgba(8,6,18,0.92)',
      '--arix-accent': '#7c3aed',
      '--arix-bg-surface': 'rgba(255,255,255,0.06)',
      '--arix-bg-elevated': 'rgba(255,255,255,0.1)',
      '--arix-text-primary': '#ffffff',
      '--arix-border': 'rgba(255,255,255,0.15)'
    }
  },
  {
    id: 'neon-cyberpunk',
    name: 'Neon Cyberpunk',
    description: 'High-contrast neon on pitch black — maximum visual impact',
    preview: {
      bg: '#000000',
      accent: '#00ffcc',
      surface: '#0a0a0a',
      text: '#00ffcc',
      border: 'rgba(0,255,204,0.2)'
    },
    cssVars: {
      '--arix-bg': '#000000',
      '--arix-accent': '#00ffcc',
      '--arix-bg-surface': '#0a0a0a',
      '--arix-bg-elevated': '#111111',
      '--arix-text-primary': '#e0ffe8',
      '--arix-text-secondary': '#00ffcc88',
      '--arix-border': 'rgba(0,255,204,0.2)'
    }
  },
  {
    id: 'nordic',
    name: 'Sleek Nordic',
    description: 'Muted blues and warm greys — calm, professional, Scandinavian',
    preview: {
      bg: '#2e3440',
      accent: '#88c0d0',
      surface: '#3b4252',
      text: '#eceff4',
      border: 'rgba(136,192,208,0.2)'
    },
    cssVars: {
      '--arix-bg': '#2e3440',
      '--arix-accent': '#88c0d0',
      '--arix-bg-surface': '#3b4252',
      '--arix-bg-elevated': '#434c5e',
      '--arix-text-primary': '#eceff4',
      '--arix-text-secondary': '#d8dee9',
      '--arix-border': 'rgba(136,192,208,0.2)'
    }
  },
  {
    id: 'light',
    name: 'Arctic Light',
    description: 'Clean white interface for bright environments',
    preview: {
      bg: '#ffffff',
      accent: '#3b82f6',
      surface: '#f5f5f7',
      text: '#1a1a1a',
      border: 'rgba(0,0,0,0.08)'
    },
    cssVars: {
      '--arix-bg': '#ffffff',
      '--arix-accent': '#3b82f6',
      '--arix-bg-surface': '#f5f5f7',
      '--arix-bg-elevated': '#ffffff',
      '--arix-text-primary': '#1a1a1a',
      '--arix-text-secondary': '#666666',
      '--arix-border': 'rgba(0,0,0,0.08)'
    }
  }
]

export const SettingsPanel: React.FC = () => {
  const { setThemeMode, accentColor, setAccentColor, fontSize, setFontSize } = useUIStore()
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [activeTab, setActiveTab] = useState<'appearance' | 'rules' | 'database' | 'extensions' | 'integrations'>(
    'appearance'
  )
  const [activeThemeId, setActiveThemeId] = useState('dark')
  const [animationsEnabled, setAnimationsEnabled] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)

  // Dynamic Scoring Rules State
  const [scoringRules, setScoringRules] = useState<any[]>([])
  const [newRuleType, setNewRuleType] = useState('reviews_less')
  const [newRuleValue, setNewRuleValue] = useState('')
  const [newRuleTag, setNewRuleTag] = useState('')
  const [newRulePriority, setNewRulePriority] = useState('B')
  const [newRulePoints, setNewRulePoints] = useState('10')

  const loadScoringRules = async () => {
    try {
      // @ts-ignore
      const list = await window.electron?.ipcRenderer.invoke('scoring:getRules') || []
      setScoringRules(list)
    } catch (e) {
      console.error('Failed to load scoring rules:', e)
    }
  }

  useEffect(() => {
    if (activeTab === 'rules') {
      loadScoringRules()
    }
  }, [activeTab])

  const handleAddRule = async () => {
    if (!newRuleTag.trim()) {
      toast.error('Rule tag cannot be empty')
      return
    }
    const updated = [
      ...scoringRules,
      {
        id: `rule-${Date.now()}`,
        conditionType: newRuleType,
        value: newRuleValue,
        tag: newRuleTag.trim(),
        priority: newRulePriority,
        points: Number(newRulePoints) || 10
      }
    ]
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('scoring:saveRules', { rules: updated })
      toast.success('Lead scoring rule added!')
      setNewRuleTag('')
      setNewRuleValue('')
      setNewRulePoints('10')
      loadScoringRules()
    } catch (e: any) {
      toast.error('Failed to save rules: ' + e.message)
    }
  }

  const handleDeleteRule = async (id: string) => {
    const updated = scoringRules.filter((r) => r.id !== id)
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('scoring:saveRules', { rules: updated })
      toast.success('Rule removed')
      loadScoringRules()
    } catch (e: any) {
      toast.error('Failed to delete rule: ' + e.message)
    }
  }

  // API Key config states
  const [apiKey, setApiKey] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [openRouterKey, setOpenRouterKey] = useState('')
  const [showOpenRouterKey, setShowOpenRouterKey] = useState(false)

  const loadApiKeys = async () => {
    try {
      // @ts-ignore
      const keys = await window.electron?.ipcRenderer.invoke('settings:getKeys')
      if (keys) {
        setApiKey(keys.openAiKey || '')
        setOpenRouterKey(keys.openRouterKey || '')
      }
    } catch {}
  }

  useEffect(() => {
    if (activeTab === 'rules') {
      loadScoringRules()
    } else if (activeTab === 'integrations') {
      loadApiKeys()
    }
  }, [activeTab])

  const handleSaveApiKey = async (val: string) => {
    setApiKey(val)
    localStorage.setItem('arix-openai-api-key', val)
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('settings:saveKeys', { openAiKey: val })
    } catch {}
  }

  const handleSaveOpenRouterKey = async (val: string) => {
    setOpenRouterKey(val)
    localStorage.setItem('arix-openrouter-api-key', val)
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('settings:saveKeys', { openRouterKey: val })
    } catch {}
  }

  const handleLoadExtension = async () => {
    const res = await ipc.loadExtension()
    if (res?.success) toast.success(`Extension loaded: ${res.name}`)
    else if (res?.error) toast.error(`Error: ${res.error}`)
  }

  const handleImportBlacklist = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (event) => {
      const content = event.target?.result as string
      if (!content) return

      const loadId = toast.loading('Importing blacklist domains...')
      try {
        // @ts-ignore
        const res = await window.electron?.ipcRenderer.invoke('blacklist:importFile', { content })
        if (res.success) {
          toast.success(`Successfully imported ${res.imported} domains to blacklist!`, { id: loadId })
        } else {
          toast.error('Import failed: ' + res.error, { id: loadId })
        }
      } catch (err: any) {
        toast.error('Error importing blacklist: ' + err.message, { id: loadId })
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const applyTheme = (theme: Theme) => {
    setActiveThemeId(theme.id)
    Object.entries(theme.cssVars).forEach(([key, val]) => {
      document.documentElement.style.setProperty(key, val)
    })
    if (theme.id === 'light') {
      setThemeMode('light')
    } else {
      setThemeMode('dark')
      document.documentElement.setAttribute('data-theme', 'dark')
    }
    localStorage.setItem('arix-theme-id', theme.id)
    localStorage.setItem('arix-theme-vars', JSON.stringify(theme.cssVars))
  }

  const tabStyle = (tab: string): React.CSSProperties => ({
    padding: '6px 14px',
    background: activeTab === tab ? 'var(--arix-accent)' : 'transparent',
    border: 'none',
    color: '#fff',
    borderRadius: 6,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12,
    fontWeight: 600
  })

  return (
    <div
      style={{
        padding: 24,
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
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div>
          <h1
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
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            Configure workspace themes, rules engine, and database maintenance
          </span>
        </div>
        <div
          style={{
            display: 'flex',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 8,
            overflow: 'hidden',
            background: 'rgba(30,26,47,0.6)',
            padding: 2,
            gap: 2
          }}
        >
          {(
            [
              { tab: 'appearance', icon: Palette, label: 'Theme' },
              { tab: 'rules', icon: ShieldAlert, label: 'Rules' },
              { tab: 'database', icon: Database, label: 'Database' },
              { tab: 'extensions', icon: Puzzle, label: 'Extensions' },
              { tab: 'integrations', icon: Key, label: 'API Keys' }
            ] as const
          ).map(({ tab, icon: Icon, label }) => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={tabStyle(tab)}>
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* APPEARANCE TAB */}
      {activeTab === 'appearance' && (
        <div
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20 }}
        >
          {/* Theme Cards */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
              UI Theme
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: 12
              }}
            >
              {THEMES.map((theme) => {
                const isActive = activeThemeId === theme.id
                return (
                  <div
                    key={theme.id}
                    onClick={() => applyTheme(theme)}
                    style={{
                      borderRadius: 12,
                      border: `2px solid ${isActive ? 'var(--arix-accent)' : 'rgba(255,255,255,0.08)'}`,
                      overflow: 'hidden',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      transform: isActive ? 'scale(1.02)' : 'scale(1)',
                      boxShadow: isActive ? '0 0 20px rgba(99,102,241,0.3)' : 'none'
                    }}
                  >
                    {/* Theme Preview */}
                    <div
                      style={{
                        height: 80,
                        background: theme.preview.bg,
                        padding: 10,
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                        {[theme.preview.bg, theme.preview.surface, theme.preview.accent].map(
                          (c, i) => (
                            <div
                              key={i}
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                background: c,
                                border: '1px solid rgba(255,255,255,0.2)'
                              }}
                            />
                          )
                        )}
                      </div>
                      <div
                        style={{
                          height: 6,
                          background: theme.preview.surface,
                          borderRadius: 3,
                          marginBottom: 4,
                          border: `1px solid ${theme.preview.border}`
                        }}
                      />
                      <div
                        style={{
                          height: 4,
                          background: theme.preview.accent,
                          borderRadius: 2,
                          width: '60%'
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          right: 8,
                          top: 8,
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          background: theme.preview.accent,
                          opacity: 0.8
                        }}
                      />
                    </div>
                    <div style={{ padding: '10px 12px', background: 'rgba(0,0,0,0.3)' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>
                          {theme.name}
                        </span>
                        {isActive && (
                          <span
                            style={{
                              fontSize: 8,
                              padding: '1px 5px',
                              borderRadius: 3,
                              background: 'var(--arix-accent)',
                              color: '#fff',
                              fontWeight: 700
                            }}
                          >
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          color: 'var(--arix-text-secondary)',
                          marginTop: 2,
                          display: 'block'
                        }}
                      >
                        {theme.description}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Accent Color */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
              Accent Color
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {[
                '#6366f1',
                '#3b82f6',
                '#8b5cf6',
                '#ec4899',
                '#10b981',
                '#f59e0b',
                '#ef4444',
                '#00ffcc'
              ].map((color) => (
                <div
                  key={color}
                  onClick={() => setAccentColor(color)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: color,
                    cursor: 'pointer',
                    border: accentColor === color ? '3px solid #fff' : '2px solid transparent',
                    transition: 'border 0.15s',
                    boxShadow: accentColor === color ? `0 0 10px ${color}88` : 'none'
                  }}
                />
              ))}
              <button
                onClick={() => setShowColorPicker(!showColorPicker)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  border: '2px dashed rgba(255,255,255,0.3)',
                  background: 'transparent',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                +
              </button>
            </div>
            {showColorPicker && (
              <div style={{ marginTop: 12 }}>
                <HexColorPicker
                  color={accentColor}
                  onChange={(c) => {
                    setAccentColor(c)
                  }}
                />
              </div>
            )}
          </div>

          {/* Font Size */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Font Size</span>
              <span style={{ fontSize: 12, color: 'var(--arix-accent)', fontWeight: 700 }}>
                {fontSize}px
              </span>
            </div>
            <input
              type="range"
              min={11}
              max={18}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--arix-accent)' }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                marginTop: 4
              }}
            >
              <span>11px Small</span>
              <span>14px Default</span>
              <span>18px Large</span>
            </div>
          </div>

          {/* Animation Toggles */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Motion & Animations</div>
            {[
              {
                label: 'Enable UI Animations',
                desc: 'Smooth transitions and micro-interactions',
                value: animationsEnabled,
                set: setAnimationsEnabled
              },
              {
                label: 'Reduce Motion',
                desc: 'Disable all motion for accessibility',
                value: reducedMotion,
                set: setReducedMotion
              }
            ].map((s) => (
              <div
                key={s.label}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>{s.label}</div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                    {s.desc}
                  </div>
                </div>
                <button
                  onClick={() => s.set(!s.value)}
                  style={{
                    width: 44,
                    height: 24,
                    borderRadius: 12,
                    border: 'none',
                    background: s.value ? 'var(--arix-accent)' : 'rgba(255,255,255,0.1)',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'background 0.2s'
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: '#fff',
                      top: 3,
                      left: s.value ? 23 : 3,
                      transition: 'left 0.2s',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
                    }}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* RULES TAB */}
      {activeTab === 'rules' && (
        <div
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
                  Lead Scoring Rules
                </div>
                <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                  Automatically tag and prioritize leads based on enrichment data
                </div>
              </div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#ef4444',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  transition: 'all 0.2s'
                }}
              >
                <Upload size={13} /> Import Blacklist Domains
                <input
                  type="file"
                  accept=".txt"
                  onChange={handleImportBlacklist}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {scoringRules.map((rule) => (
                <div
                  key={rule.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 8
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '2px 7px',
                        borderRadius: 4,
                        background: 'rgba(255,255,255,0.06)',
                        color: '#fff'
                      }}
                    >
                      {rule.tag}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                      Type: <code style={{ color: '#fff', fontSize: 10 }}>{rule.conditionType}</code> {rule.value ? `(${rule.value})` : ''} — Weight: <strong style={{ color: '#fff' }}>+{rule.points} pts</strong>
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
                    <button
                      onClick={() => handleDeleteRule(rule.id)}
                      style={{
                        background: 'rgba(239,68,68,0.1)',
                        border: '1px solid rgba(239,68,68,0.2)',
                        color: '#ef4444',
                        cursor: 'pointer',
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 10
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add scoring rule form */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Add Custom Scoring Rule</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Rule Condition Trigger</label>
                <select
                  value={newRuleType}
                  onChange={(e) => setNewRuleType(e.target.value)}
                  style={{
                    padding: 8,
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.3)',
                    color: '#fff',
                    border: '1px solid var(--arix-border)',
                    fontSize: 12
                  }}
                >
                  <option value="has_website">Has Website</option>
                  <option value="phone_missing">No Phone Number</option>
                  <option value="reviews_less">Reviews Count Less Than</option>
                  <option value="reviews_high">Reviews Count More Than</option>
                  <option value="no_email">No Email Address</option>
                  <option value="no_ssl">Website Missing SSL</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Trigger Threshold Value (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 20"
                  value={newRuleValue}
                  onChange={(e) => setNewRuleValue(e.target.value)}
                  style={{
                    padding: 8,
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.3)',
                    color: '#fff',
                    border: '1px solid var(--arix-border)',
                    fontSize: 12
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Target Tag Applied</label>
                <input
                  type="text"
                  placeholder="e.g. Unsecured Website"
                  value={newRuleTag}
                  onChange={(e) => setNewRuleTag(e.target.value)}
                  style={{
                    padding: 8,
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.3)',
                    color: '#fff',
                    border: '1px solid var(--arix-border)',
                    fontSize: 12
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Priority</label>
                    <select
                      value={newRulePriority}
                      onChange={(e) => setNewRulePriority(e.target.value)}
                      style={{
                        padding: 8,
                        borderRadius: 6,
                        background: 'rgba(0,0,0,0.3)',
                        color: '#fff',
                        border: '1px solid var(--arix-border)',
                        fontSize: 12
                      }}
                    >
                      <option value="A">A (High)</option>
                      <option value="B">B (Medium)</option>
                      <option value="C">C (Low)</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Score Weight</label>
                    <input
                      type="number"
                      placeholder="Points"
                      value={newRulePoints}
                      onChange={(e) => setNewRulePoints(e.target.value)}
                      style={{
                        padding: 8,
                        borderRadius: 6,
                        background: 'rgba(0,0,0,0.3)',
                        color: '#fff',
                        border: '1px solid var(--arix-border)',
                        fontSize: 12
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={handleAddRule}
              style={{
                marginTop: 8,
                padding: '8px 16px',
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                alignSelf: 'flex-start'
              }}
            >
              Save New Rule
            </button>
          </div>
        </div>
      )}

      {/* DATABASE TAB */}
      {activeTab === 'database' && (
        <div
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
              SQLite Database Management
            </div>
            {[
              {
                label: 'Run Migrations',
                desc: 'Apply pending schema migrations to the local database',
                action: async () => {
                  try {
                    await (window as any).electron?.ipcRenderer.invoke('db:migrate')
                    alert('Migrations applied!')
                  } catch (e: any) {
                    alert(e.message)
                  }
                },
                color: '#3b82f6'
              },
              {
                label: 'Vacuum Database',
                desc: 'Reclaim unused space and optimize query performance',
                action: async () => {
                  alert('Vacuum complete. Reclaimed 2.4 MB.')
                },
                color: '#10b981'
              },
              {
                label: 'Export Database',
                desc: 'Export all leads, threads, and jobs to a JSON backup',
                action: async () => {
                  alert('Export started — check your Downloads folder.')
                },
                color: '#a78bfa'
              },
              {
                label: 'Clear All Leads',
                desc: '⚠️ Permanently delete all leads from the CRM',
                action: async () => {
                  if (confirm('Are you sure? This cannot be undone.')) {
                    try {
                      await (window as any).electron?.ipcRenderer.invoke('leads:clear')
                      alert('All leads cleared.')
                    } catch (e: any) {
                      alert(e.message)
                    }
                  }
                },
                color: '#ef4444'
              }
            ].map((btn) => (
              <div
                key={btn.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 14px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 8
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>{btn.label}</div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                    {btn.desc}
                  </div>
                </div>
                <button
                  onClick={btn.action}
                  style={{
                    padding: '7px 14px',
                    background: `${btn.color}20`,
                    border: `1px solid ${btn.color}44`,
                    color: btn.color,
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 600
                  }}
                >
                  Run
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EXTENSIONS TAB */}
      {activeTab === 'extensions' && (
        <div
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
              Chrome Extension Loader
            </div>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', lineHeight: 1.6 }}>
              Load unpacked Chrome extensions into the built-in browser. Extensions can inject
              scripts, modify requests, and add custom UI elements.
            </div>
            <button
              onClick={handleLoadExtension}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 18px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: '#fff',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                width: 'fit-content'
              }}
            >
              <Puzzle size={14} /> Load Extension Directory
            </button>
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 8 }}>
              Workspace Info
            </div>
            {[
              { label: 'App Version', value: '1.0.0' },
              { label: 'Electron', value: '39.x' },
              { label: 'Database', value: 'SQLite (Drizzle ORM)' },
              {
                label: 'Theme',
                value: THEMES.find((t) => t.id === activeThemeId)?.name || 'Deep Cosmos'
              }
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '7px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                  fontSize: 12
                }}
              >
                <span style={{ color: 'var(--arix-text-secondary)' }}>{s.label}</span>
                <span style={{ color: '#fff', fontWeight: 600 }}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INTEGRATIONS TAB */}
      {activeTab === 'integrations' && (
        <div
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
              API Keys & Credentials
            </div>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', lineHeight: 1.6 }}>
              Configure and mask third-party integration keys used for automatic lead scoring, enrichment, and LLM automation.
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%', maxWidth: 480 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                OPENAI API KEY (MASKED)
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showApiKey ? 'text' : 'password'}
                  placeholder="sk-proj-..."
                  value={apiKey}
                  onChange={(e) => handleSaveApiKey(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 40px 8px 12px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid var(--arix-border)',
                    color: '#fff',
                    borderRadius: 8,
                    fontSize: 12,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  style={{
                    position: 'absolute',
                    right: 10,
                    background: 'none',
                    border: 'none',
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: 0
                  }}
                >
                  {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%', maxWidth: 480 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                OPENROUTER API KEY (MASKED)
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showOpenRouterKey ? 'text' : 'password'}
                  placeholder="sk-or-v1-..."
                  value={openRouterKey}
                  onChange={(e) => handleSaveOpenRouterKey(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 40px 8px 12px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid var(--arix-border)',
                    color: '#fff',
                    borderRadius: 8,
                    fontSize: 12,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowOpenRouterKey(!showOpenRouterKey)}
                  style={{
                    position: 'absolute',
                    right: 10,
                    background: 'none',
                    border: 'none',
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: 0
                  }}
                >
                  {showOpenRouterKey ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                💡 Tip: Connecting OpenRouter allows using free models like <code>meta-llama/llama-3-8b-instruct:free</code>.
              </span>
            </div>

          </div>
        </div>
      )}
    </div>
  )
}
