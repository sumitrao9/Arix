import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useUIStore } from '../../stores/ui.store'
import { ipc } from '../../lib/ipc'
import { HexColorPicker } from 'react-colorful'
import {
  Palette,
  Database,
  ShieldAlert,
  Puzzle,
  Key,
  Eye,
  EyeOff,
  Upload,
  Lock,
  Shield,
  Mail,
  Cpu,
  LayoutPanelLeft,
  Sparkles,
  Keyboard
} from 'lucide-react'

import { ThemeMarketplace } from '../../components/shared/ThemeMarketplace'
import { CustomWallpapers } from '../../components/shared/CustomWallpapers'
import { CustomFonts } from '../../components/shared/CustomFonts'
import { CustomCSS } from '../../components/shared/CustomCSS'
import { BlurIntensity } from '../../components/shared/BlurIntensity'
import { AnimatedBackgrounds } from '../../components/shared/AnimatedBackgrounds'
import { RoundedCorners } from '../../components/shared/RoundedCorners'
import { TransparencySlider } from '../../components/shared/TransparencySlider'
import { DensityControls } from '../../components/shared/DensityControls'
import { PerWorkspaceThemes } from '../../components/shared/PerWorkspaceThemes'
import { SavedUILayouts } from '../../components/shared/SavedUILayouts'
import { DashboardTemplates } from '../../components/shared/DashboardTemplates'
import { StartupLayout } from '../../components/shared/StartupLayout'
import { SidebarCustomizer } from '../../components/shared/SidebarCustomizer'
import { ShortcutCustomizer } from '../../components/shared/ShortcutCustomizer'
import { Breadcrumbs } from '../../components/shared/Breadcrumbs'
import { Tooltip } from '../../components/shared/Tooltip'

import { PerformanceDashboard } from '../professional/PerformanceDashboard'
import { ActionHistory } from '../professional/ActionHistory'
import { MacroRecorder } from '../professional/MacroRecorder'
import { KeyboardMapper } from '../professional/KeyboardMapper'
import { WorkspaceManager } from '../professional/WorkspaceManager'
import {
  PluginHealthMonitor,
  ServiceMonitor,
  ErrorDashboard,
  DependencyViewer
} from '../professional/SystemMonitors'

import { SpotlightSearch } from '../premium/SpotlightSearch'
import { ActivityCenter } from '../premium/ActivityCenter'
import { QuickActions } from '../premium/QuickActions'
import { FloatingDock } from '../premium/FloatingDock'
import { SnapLayouts } from '../premium/SnapLayouts'
import { SidePanels } from '../premium/SidePanels'
import { CustomWorkspace } from '../premium/CustomWorkspace'
import { DashboardBuilder } from '../premium/DashboardBuilder'
import { WindowSync } from '../premium/WindowSync'
import { Recommendations } from '../premium/Recommendations'
import { RecentItems } from '../premium/RecentItems'
import { ArcSidebar } from '../premium/ArcSidebar'
import { ActivityBar } from '../premium/ActivityBar'
import { AIReadyHooks } from '../premium/AIReadyHooks'
import { KeyboardFirstUI } from '../premium/KeyboardFirstUI'
import { StartupWorkflows } from '../premium/StartupWorkflows'
import { WorkspaceSwitcher } from '../premium/WorkspaceSwitcher'
import { QuickLook } from '../premium/QuickLook'
import { SlashCommands } from '../premium/SlashCommands'
import { GlobalCommandPalette } from '../../components/shared/GlobalCommandPalette'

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
      '--arix-border': 'rgba(255,255,255,0.04)'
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
      border: 'rgba(255,255,255,0.06)'
    },
    cssVars: {
      '--arix-bg': 'rgba(8,6,18,0.92)',
      '--arix-accent': '#7c3aed',
      '--arix-bg-surface': 'rgba(255,255,255,0.06)',
      '--arix-bg-elevated': 'rgba(255,255,255,0.1)',
      '--arix-text-primary': '#ffffff',
      '--arix-border': 'rgba(255,255,255,0.04)'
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
      border: 'rgba(0,255,204,0.08)'
    },
    cssVars: {
      '--arix-bg': '#000000',
      '--arix-accent': '#00ffcc',
      '--arix-bg-surface': '#0a0a0a',
      '--arix-bg-elevated': '#111111',
      '--arix-text-primary': '#e0ffe8',
      '--arix-text-secondary': '#00ffcc88',
      '--arix-border': 'rgba(0,255,204,0.05)'
    }
  },
  {
    id: 'opera-gx',
    name: 'Opera GX Redux',
    description: 'Pitch black, glowing neon red accents, and high-tech gaming console deck styling',
    preview: {
      bg: '#050507',
      accent: '#ff003c',
      surface: '#0e0e12',
      text: '#ffffff',
      border: 'rgba(255, 0, 60, 0.12)'
    },
    cssVars: {
      '--arix-bg': '#050507',
      '--arix-accent': '#ff003c',
      '--arix-bg-surface': 'rgba(14,14,18,0.7)',
      '--arix-bg-elevated': 'rgba(22,22,28,0.95)',
      '--arix-bg-hover': 'rgba(255,0,60,0.08)',
      '--arix-text-primary': '#ffffff',
      '--arix-text-secondary': 'rgba(255,255,255,0.6)',
      '--arix-border': 'rgba(255, 255, 255, 0.04)',
      '--arix-border-hover': 'rgba(255, 0, 60, 0.35)'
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
      border: 'rgba(136,192,208,0.08)'
    },
    cssVars: {
      '--arix-bg': '#2e3440',
      '--arix-accent': '#88c0d0',
      '--arix-bg-surface': '#3b4252',
      '--arix-bg-elevated': '#434c5e',
      '--arix-text-primary': '#eceff4',
      '--arix-text-secondary': '#d8dee9',
      '--arix-border': 'rgba(255, 255, 255, 0.04)'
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
      border: 'rgba(0,0,0,0.04)'
    },
    cssVars: {
      '--arix-bg': '#ffffff',
      '--arix-accent': '#3b82f6',
      '--arix-bg-surface': '#f5f5f7',
      '--arix-bg-elevated': '#ffffff',
      '--arix-text-primary': '#1a1a1a',
      '--arix-text-secondary': '#666666',
      '--arix-border': 'rgba(0,0,0,0.03)'
    }
  }
]

export const SettingsPanel: React.FC = () => {
  const { setThemeMode, accentColor, setAccentColor, fontSize, setFontSize, setActiveModule } =
    useUIStore() as any
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [activeTab, setActiveTab] = useState<
    | 'appearance'
    | 'rules'
    | 'database'
    | 'extensions'
    | 'integrations'
    | 'security'
    | 'widgets'
    | 'system'
    | 'workspace'
  >('appearance')
  const [activeThemeId, setActiveThemeId] = useState(() => {
    return localStorage.getItem('arix-theme-id') || 'dark'
  })
  const [animationsEnabled, setAnimationsEnabled] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)

  // Workspace / premium module wiring state
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const [snapOpen, setSnapOpen] = useState(false)
  const [slashOpen, setSlashOpen] = useState(false)
  const [quickLookOpen, setQuickLookOpen] = useState(false)
  const [premiumPaletteOpen, setPremiumPaletteOpen] = useState(false)

  const noop = () => {}

  const demoQuickActions = [
    {
      id: '1',
      title: 'New Lead',
      description: 'Create a new lead entry',
      shortcut: '⌘N',
      onExecute: noop
    },
    {
      id: '2',
      title: 'Run Scraper',
      description: 'Execute a crawl job',
      shortcut: '⌘R',
      onExecute: noop
    },
    {
      id: '3',
      title: 'Export Data',
      description: 'Export table to CSV',
      shortcut: '⌘E',
      onExecute: noop
    }
  ]
  const demoActivityEvents = [
    {
      id: '1',
      type: 'notification' as const,
      title: 'Crawl complete',
      description: 'Finished 42 pages',
      timestamp: new Date()
    },
    {
      id: '2',
      type: 'error' as const,
      title: 'IMAP timeout',
      description: 'Retry scheduled',
      timestamp: new Date(),
      read: false
    }
  ] as any
  const demoDockItems = [
    { id: '1', label: 'Dashboard', onClick: () => setActiveModule('home') },
    { id: '2', label: 'Browser', onClick: () => setActiveModule('browser') },
    { id: '3', label: 'Leads', onClick: () => setActiveModule('leads') }
  ]
  const demoSidebarItems = [
    { id: 'dashboard', label: 'Dashboard', onClick: () => setActiveModule('home') },
    { id: 'browser', label: 'Browser', onClick: () => setActiveModule('browser') },
    { id: 'leads', label: 'Leads', onClick: () => setActiveModule('leads') }
  ]
  const demoActivityBarItems = [
    {
      id: 'home',
      title: 'Dashboard',
      icon: <Palette size={12} />,
      active: activeTab === 'appearance',
      onClick: () => setActiveTab('appearance')
    },
    {
      id: 'rules',
      title: 'Rules',
      icon: <ShieldAlert size={12} />,
      onClick: () => setActiveTab('rules')
    },
    {
      id: 'db',
      title: 'Database',
      icon: <Database size={12} />,
      onClick: () => setActiveTab('database')
    }
  ] as any
  const demoRecommendations = [
    {
      id: '1',
      title: 'Add Phone Enrichment',
      description: 'Enrich 12 leads missing phone numbers',
      score: 92,
      reason: 'High impact'
    },
    {
      id: '2',
      title: 'Start Warm-up',
      description: 'Begin domain warm-up sequence',
      score: 76,
      reason: 'Recommended'
    }
  ]
  const demoRecentItems = [
    {
      id: '1',
      title: 'Dashboard View',
      subtitle: 'Home module',
      timestamp: new Date(),
      type: 'command' as const
    },
    { id: '2', title: 'leads.csv', subtitle: 'File', timestamp: new Date(), type: 'file' as const }
  ]
  const demoAIHooks = [
    {
      id: '1',
      label: 'Enrich Selected Lead',
      description: 'Run AI enrichment',
      status: 'ready' as const,
      onExecute: noop
    },
    {
      id: '2',
      label: 'Write Campaign Copy',
      description: 'Generate email copy',
      status: 'idle' as const,
      onExecute: noop
    }
  ]
  const demoWindows = [
    {
      id: 'main',
      title: 'Arix',
      size: { width: 1280, height: 800 },
      position: { x: 100, y: 100 },
      focused: true,
      syncing: false
    },
    {
      id: 'browser',
      title: 'Browser Window',
      size: { width: 800, height: 600 },
      position: { x: 400, y: 200 },
      focused: false,
      syncing: false
    }
  ]
  const demoSidePanels = []
  const demoCustomLayouts = [
    {
      id: '1',
      name: 'Focus',
      panels: [{ type: 'browser', position: 'right', width: 400 }],
      theme: 'dark'
    },
    {
      id: '2',
      name: 'CRM',
      panels: [{ type: 'leads', position: 'left', width: 320 }],
      theme: 'dark'
    }
  ] as any
  const demoDashboardWidgets = [
    { id: '1', type: 'chart' as const, title: 'Revenue', x: 0, y: 0, w: 4, h: 2 },
    { id: '2', type: 'stats' as const, title: 'Leads', x: 4, y: 0, w: 2, h: 2 }
  ]
  const demoWorkspaces = [
    { id: '1', name: 'Default', color: '#3b82f6' },
    { id: '2', name: 'Sales', color: '#22c55e' },
    { id: '3', name: 'Data', color: '#a855f7' }
  ]
  const demoWorkflows = [
    {
      id: '1',
      name: 'Daily Crawl',
      enabled: true,
      steps: [{ id: 's1', label: 'Start Crawler', type: 'trigger' as const }]
    },
    {
      id: '2',
      name: 'Lead Enrich',
      enabled: false,
      steps: [{ id: 's1', label: 'Enrich', type: 'action' as const }]
    }
  ]
  const demoSlashCommands = [
    { id: '1', label: '/lead', description: 'Create new lead', onSelect: noop },
    { id: '2', label: '/campaign', description: 'New campaign', onSelect: noop },
    { id: '3', label: '/scrape', description: 'Run scraper', onSelect: noop }
  ]
  const demoPaletteCommands = [
    { id: '1', label: 'Open Settings', shortcut: '⌘,', action: () => setActiveTab('appearance') },
    { id: '2', label: 'Toggle Sidebar', shortcut: '⌘B', action: noop },
    { id: '3', label: 'Focus Search', shortcut: '⌘K', action: noop }
  ]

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
      const list = (await window.electron?.ipcRenderer.invoke('scoring:getRules')) || []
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
  const [openRouterModel, setOpenRouterModel] = useState('meta-llama/llama-3-8b-instruct:free')
  const [temperature, setTemperature] = useState(0.7)
  const [maxTokens, setMaxTokens] = useState(1000)
  const [systemPrompt, setSystemPrompt] = useState(
    'You are an advanced cold outreach sales engineer. Write clear, personalized emails.'
  )

  // App Lock states
  const [appLockEnabled, setAppLockEnabled] = useState(false)
  const [setupPin, setSetupPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [disablePin, setDisablePin] = useState('')

  const checkAppLockStatus = async () => {
    try {
      // @ts-ignore
      const enabled = await window.electron?.ipcRenderer.invoke('appLock:isEnabled')
      setAppLockEnabled(!!enabled)
    } catch {}
  }

  const handleSetupAppLock = async () => {
    if (setupPin.length < 4 || setupPin.length > 6) {
      toast.error('PIN must be 4-6 digits')
      return
    }
    if (setupPin !== confirmPin) {
      toast.error('PINs do not match')
      return
    }
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('appLock:setup', { pin: setupPin })
      if (res?.success) {
        toast.success('App Lock configured successfully!')
        setSetupPin('')
        setConfirmPin('')
        checkAppLockStatus()
      } else {
        toast.error(res?.error || 'Failed to setup App Lock')
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDisableAppLock = async () => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('appLock:disable', { pin: disablePin })
      if (res?.success) {
        toast.success('App Lock disabled successfully!')
        setDisablePin('')
        checkAppLockStatus()
      } else {
        toast.error(res?.error || 'Incorrect PIN')
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const loadApiKeys = async () => {
    try {
      // @ts-ignore
      const keys = await window.electron?.ipcRenderer.invoke('settings:getKeys')
      if (keys) {
        setApiKey(keys.openAiKey || '')
        setOpenRouterKey(keys.openRouterKey || '')
        setOpenRouterModel(keys.openRouterModel || 'meta-llama/llama-3-8b-instruct:free')
        setTemperature(keys.temperature ?? 0.7)
        setMaxTokens(keys.maxTokens ?? 1000)
        setSystemPrompt(keys.systemPrompt || '')
      }
    } catch {}
  }

  useEffect(() => {
    if (activeTab === 'rules') {
      loadScoringRules()
    } else if (activeTab === 'integrations') {
      loadApiKeys()
    } else if (activeTab === 'security') {
      checkAppLockStatus()
    }
  }, [activeTab])

  const handleSaveAllSettings = async () => {
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('settings:saveKeys', {
        openAiKey: apiKey,
        openRouterKey: openRouterKey,
        openRouterModel: openRouterModel,
        temperature: temperature,
        maxTokens: maxTokens,
        systemPrompt: systemPrompt
      })
      toast.success('API keys and model settings saved successfully!')
    } catch (e: any) {
      toast.error('Failed to save settings: ' + e.message)
    }
  }

  const handleTestConnection = async (provider: 'openai' | 'openrouter') => {
    const keyToTest = provider === 'openai' ? apiKey : openRouterKey
    if (!keyToTest) {
      toast.error('Please enter an API key first')
      return
    }
    const loadId = toast.loading('Testing API connection...')
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('settings:testConnection', {
        provider,
        key: keyToTest
      })
      if (res.success) {
        toast.success(`${provider === 'openai' ? 'OpenAI' : 'OpenRouter'} connection verified!`, {
          id: loadId
        })
      } else {
        toast.error(`Verification failed: ${res.error}`, { id: loadId })
      }
    } catch (err: any) {
      toast.error(`Connection failed: ${err.message}`, { id: loadId })
    }
  }

  const handleResetSettings = async () => {
    if (!confirm('Are you sure you want to reset all API keys, model selections, and prompts?'))
      return
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('settings:reset')
      toast.success('Settings reset successfully!')
      loadApiKeys()
    } catch (e: any) {
      toast.error('Reset failed: ' + e.message)
    }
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
          toast.success(`Successfully imported ${res.imported} domains to blacklist!`, {
            id: loadId
          })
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
            gap: 2,
            flexWrap: 'wrap'
          }}
        >
          {[
            {
              tab: 'appearance',
              icon: Palette,
              label: 'Theme',
              action: () => setActiveTab('appearance')
            },
            {
              tab: 'rules',
              icon: ShieldAlert,
              label: 'Rules',
              action: () => setActiveTab('rules')
            },
            {
              tab: 'database',
              icon: Database,
              label: 'Database',
              action: () => setActiveTab('database')
            },
            {
              tab: 'extensions',
              icon: Puzzle,
              label: 'Extensions',
              action: () => setActiveTab('extensions')
            },
            {
              tab: 'integrations',
              icon: Key,
              label: 'API Keys',
              action: () => setActiveTab('integrations')
            },
            {
              tab: 'security',
              icon: Lock,
              label: 'Security',
              action: () => setActiveTab('security')
            },
            {
              tab: 'email',
              icon: Mail,
              label: 'Email Accounts',
              action: () => setActiveModule('email-accounts')
            },
            {
              tab: 'widgets',
              icon: Sparkles,
              label: 'Widgets',
              action: () => setActiveTab('widgets')
            },
            {
              tab: 'system',
              icon: Cpu,
              label: 'System',
              action: () => setActiveTab('system')
            },
            {
              tab: 'workspace',
              icon: LayoutPanelLeft,
              label: 'Workspace',
              action: () => setActiveTab('workspace')
            }
          ].map(({ tab, icon: Icon, label, action }) => (
            <button
              key={tab}
              onClick={action}
              style={tabStyle(tab === 'email' ? 'email-dummy' : tab)}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
          <button
            onClick={() => {
              localStorage.setItem('arix-shortcuts-modal', 'true')
              window.dispatchEvent(new Event('arix-shortcuts-toggle'))
            }}
            style={tabStyle('shortcuts-dummy')}
          >
            <Keyboard size={13} /> Shortcuts
          </button>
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
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12
              }}
            >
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
                      Type:{' '}
                      <code style={{ color: '#fff', fontSize: 10 }}>{rule.conditionType}</code>{' '}
                      {rule.value ? `(${rule.value})` : ''} — Weight:{' '}
                      <strong style={{ color: '#fff' }}>+{rule.points} pts</strong>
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
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
              Add Custom Scoring Rule
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                  Rule Condition Trigger
                </label>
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
                <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                  Trigger Threshold Value (Optional)
                </label>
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
                <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                  Target Tag Applied
                </label>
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
                    <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      Priority
                    </label>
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
                    <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      Score Weight
                    </label>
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
                  try {
                    const res = await (window as any).electron?.ipcRenderer.invoke('db:vacuum')
                    if (res?.success) {
                      toast.success('Database vacuum complete!')
                    } else {
                      toast.error('Vacuum failed: ' + (res?.error || 'Unknown error'))
                    }
                  } catch (e: any) {
                    toast.error(e.message)
                  }
                },
                color: '#10b981'
              },
              {
                label: 'Backup & Export Database',
                desc: 'Export database structure and content to an encrypted backup file',
                action: async () => {
                  try {
                    const res = await (window as any).electron?.ipcRenderer.invoke('db:backup')
                    if (res?.success) {
                      toast.success(`Backup database created at:\n${res.path}`)
                    } else {
                      toast.error('Backup failed: ' + (res?.error || 'Unknown error'))
                    }
                  } catch (e: any) {
                    toast.error(e.message)
                  }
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
              Configure and mask third-party integration keys used for automatic lead scoring,
              enrichment, and LLM automation.
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                width: '100%',
                maxWidth: 480
              }}
            >
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                OPENAI API KEY (MASKED)
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showApiKey ? 'text' : 'password'}
                  placeholder="sk-proj-..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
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

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                width: '100%',
                maxWidth: 480
              }}
            >
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                OPENROUTER API KEY (MASKED)
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showOpenRouterKey ? 'text' : 'password'}
                  placeholder="sk-or-v1-..."
                  value={openRouterKey}
                  onChange={(e) => setOpenRouterKey(e.target.value)}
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
                💡 Tip: Connecting OpenRouter allows using free models like{' '}
                <code>meta-llama/llama-3-8b-instruct:free</code>.
              </span>
            </div>

            {/* Connection Test Actions */}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button
                onClick={() => handleTestConnection('openai')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  background: 'rgba(59, 130, 246, 0.15)',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  color: '#3b82f6',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Test OpenAI Connection
              </button>
              <button
                onClick={() => handleTestConnection('openrouter')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#10b981',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Test OpenRouter Connection
              </button>
            </div>

            {/* Advanced LLM Configuration */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                borderTop: '1px solid var(--arix-border)',
                paddingTop: 16,
                marginTop: 8
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>
                Advanced Model Parameters
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  width: '100%',
                  maxWidth: 480
                }}
              >
                <label
                  style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}
                >
                  OPENROUTER MODEL SELECTION
                </label>
                <select
                  value={openRouterModel}
                  onChange={(e) => setOpenRouterModel(e.target.value)}
                  style={{
                    width: '100%',
                    padding: 8,
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid var(--arix-border)',
                    color: '#fff',
                    borderRadius: 8,
                    fontSize: 12,
                    outline: 'none'
                  }}
                >
                  <option value="meta-llama/llama-3-8b-instruct:free">
                    Llama 3 8B Instruct (Free)
                  </option>
                  <option value="google/gemma-2-9b-it:free">Gemma 2 9B IT (Free)</option>
                  <option value="mistralai/mistral-7b-instruct:free">
                    Mistral 7B Instruct (Free)
                  </option>
                  <option value="openai/gpt-4o-mini">GPT-4o Mini (Paid)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: 15, width: '100%', maxWidth: 480 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                  <label
                    style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}
                  >
                    TEMPERATURE: {temperature}
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--arix-accent)' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: 140 }}>
                  <label
                    style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}
                  >
                    MAX TOKENS
                  </label>
                  <input
                    type="number"
                    value={maxTokens}
                    onChange={(e) => setMaxTokens(parseInt(e.target.value) || 1000)}
                    style={{
                      padding: 6,
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--arix-border)',
                      color: '#fff',
                      borderRadius: 8,
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  width: '100%',
                  maxWidth: 480
                }}
              >
                <label
                  style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}
                >
                  SYSTEM PROMPT
                </label>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={3}
                  style={{
                    padding: 8,
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid var(--arix-border)',
                    color: '#fff',
                    borderRadius: 8,
                    fontSize: 12,
                    outline: 'none',
                    resize: 'vertical',
                    fontFamily: 'inherit'
                  }}
                />
              </div>

              <button
                onClick={handleSaveAllSettings}
                style={{
                  marginTop: 8,
                  padding: '8px 18px',
                  background: 'var(--arix-accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  width: 'fit-content'
                }}
              >
                Save & Apply Settings
              </button>
            </div>

            {/* Reset & Backup Import/Export Panel */}
            <div
              style={{
                display: 'flex',
                gap: 10,
                borderTop: '1px solid var(--arix-border)',
                paddingTop: 16,
                marginTop: 8
              }}
            >
              <button
                onClick={handleResetSettings}
                style={{
                  padding: '7px 14px',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#ef4444',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600
                }}
              >
                Reset API Settings
              </button>

              <button
                onClick={async () => {
                  try {
                    const data = {
                      openRouterModel,
                      temperature,
                      maxTokens,
                      systemPrompt,
                      openRouterKey,
                      openAiKey: apiKey
                    }
                    const blob = new Blob([JSON.stringify(data, null, 2)], {
                      type: 'application/json'
                    })
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = 'arix-api-settings-backup.json'
                    document.body.appendChild(a)
                    a.click()
                    document.body.removeChild(a)
                    URL.revokeObjectURL(url)
                    toast.success('Settings configuration exported successfully!')
                  } catch (e: any) {
                    toast.error('Export failed: ' + e.message)
                  }
                }}
                style={{
                  padding: '7px 14px',
                  background: 'rgba(167, 139, 250, 0.15)',
                  border: '1px solid rgba(167, 139, 250, 0.3)',
                  color: '#c084fc',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600
                }}
              >
                Export Settings
              </button>

              <label
                style={{
                  padding: '7px 14px',
                  background: 'rgba(245, 158, 11, 0.15)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: '#fbbf24',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                Import Settings
                <input
                  type="file"
                  accept=".json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const reader = new FileReader()
                    reader.onload = async (evt) => {
                      try {
                        const content = evt.target?.result as string
                        // @ts-ignore
                        const res = await window.electron?.ipcRenderer.invoke('settings:import', {
                          config: content
                        })
                        if (res.success) {
                          toast.success('Settings imported successfully!')
                          loadApiKeys()
                        } else {
                          toast.error('Import failed: ' + res.error)
                        }
                      } catch (err: any) {
                        toast.error('Import failed: ' + err.message)
                      }
                    }
                    reader.readAsText(file)
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* SECURITY TAB */}
      {activeTab === 'security' && (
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
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <Shield size={16} color="var(--arix-accent)" /> App Lock PIN Protection
            </div>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', lineHeight: 1.6 }}>
              Secure Arix using an OS-level encrypted 4-to-6 digit PIN. When enabled, Arix will
              require this PIN before allowing access to any dashboards or lead data.
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                background: appLockEnabled ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                border: appLockEnabled
                  ? '1px solid rgba(16, 185, 129, 0.3)'
                  : '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: 8,
                width: 'fit-content'
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: appLockEnabled ? '#10b981' : '#ef4444'
                }}
              />
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: appLockEnabled ? '#10b981' : '#ef4444'
                }}
              >
                {appLockEnabled ? 'App Lock Enabled (Active)' : 'App Lock Disabled (Unprotected)'}
              </span>
            </div>

            {!appLockEnabled ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  width: '100%',
                  maxWidth: 360,
                  marginTop: 8
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    SET PIN (4-6 digits)
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Enter PIN digits"
                    value={setupPin}
                    onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, ''))}
                    style={{
                      padding: '8px 12px',
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--arix-border)',
                      color: '#fff',
                      borderRadius: 8,
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    CONFIRM PIN
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Re-enter PIN digits"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                    style={{
                      padding: '8px 12px',
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--arix-border)',
                      color: '#fff',
                      borderRadius: 8,
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>
                <button
                  onClick={handleSetupAppLock}
                  style={{
                    padding: '8px 16px',
                    background: 'var(--arix-accent)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 600,
                    width: 'fit-content'
                  }}
                >
                  Enable App Lock
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  width: '100%',
                  maxWidth: 360,
                  marginTop: 8
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    ENTER CURRENT PIN TO DISABLE
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Enter PIN to disable"
                    value={disablePin}
                    onChange={(e) => setDisablePin(e.target.value.replace(/\D/g, ''))}
                    style={{
                      padding: '8px 12px',
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--arix-border)',
                      color: '#fff',
                      borderRadius: 8,
                      fontSize: 12,
                      outline: 'none'
                    }}
                  />
                </div>
                <button
                  onClick={handleDisableAppLock}
                  style={{
                    padding: '8px 16px',
                    background: 'rgba(239, 68, 68, 0.2)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#ef4444',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 600,
                    width: 'fit-content'
                  }}
                >
                  Disable App Lock
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* WIDGETS TAB — previously disconnected shared UI widgets */}
      {activeTab === 'widgets' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: 16
              }}
            >
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12
                }}
              >
                <ThemeMarketplace />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12
                }}
              >
                <CustomWallpapers />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12
                }}
              >
                <CustomFonts />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12
                }}
              >
                <CustomCSS />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <BlurIntensity />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <AnimatedBackgrounds />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <RoundedCorners />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <TransparencySlider />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <DensityControls />
              </div>
            </div>

            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <PerWorkspaceThemes />
            </div>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <SavedUILayouts />
            </div>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <DashboardTemplates />
            </div>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <StartupLayout />
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <SidebarCustomizer />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <ShortcutCustomizer />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <KeyboardMapper />
              </div>
            </div>

            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <Tooltip content="Settings panel widgets are now connected" placement="right">
                <span style={{ color: 'var(--arix-text-primary)', fontSize: 12 }}>
                  Hover me — Tooltip widget connected
                </span>
              </Tooltip>
            </div>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <Breadcrumbs
                items={[
                  { label: 'Settings', icon: <Palette size={10} />, isActive: true },
                  { label: 'Widgets', onClick: noop }
                ]}
              />
            </div>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <WorkspaceManager />
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM TAB — professional modules */}
      {activeTab === 'system' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <PerformanceDashboard />
            </div>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <ActionHistory />
            </div>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <MacroRecorder />
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 180
                }}
              >
                <PluginHealthMonitor />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 180
                }}
              >
                <ServiceMonitor />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 180
                }}
              >
                <ErrorDashboard />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 180
                }}
              >
                <DependencyViewer />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WORKSPACE TAB — previously disconnected premium modules */}
      {activeTab === 'workspace' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <WorkspaceSwitcher workspaces={demoWorkspaces} current="1" onSwitch={noop} />
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 240
                }}
              >
                <ActivityBar items={demoActivityBarItems} />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 2,
                  minWidth: 320
                }}
              >
                <CustomWorkspace layouts={demoCustomLayouts} onSave={noop} onApply={noop} />
              </div>
            </div>

            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <DashboardBuilder widgets={demoDashboardWidgets} onSave={noop} />
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <WindowSync windows={demoWindows} onSync={noop} onFocus={noop} />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <SidePanels
                  panels={demoSidePanels}
                  onToggle={noop}
                  onResize={noop}
                  onClose={noop}
                />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <SnapLayouts open={snapOpen} onSelect={noop} onClose={() => setSnapOpen(false)} />
                <button
                  onClick={() => setSnapOpen(!snapOpen)}
                  style={{
                    marginTop: 8,
                    padding: '4px 10px',
                    fontSize: 10,
                    cursor: 'pointer',
                    background: 'var(--arix-bg-surface)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  {snapOpen ? 'Close' : 'Open'} Snap Layouts
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <ActivityCenter events={demoActivityEvents} onMarkRead={noop} onClearAll={noop} />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <QuickActions actions={demoQuickActions} title="Quick Actions" />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <FloatingDock items={demoDockItems} position="bottom" />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <Recommendations items={demoRecommendations} onAccept={noop} onDismiss={noop} />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <RecentItems items={demoRecentItems} onSelect={noop} maxItems={8} />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <AIReadyHooks actions={demoAIHooks} onActionStatusChange={noop} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <ArcSidebar items={demoSidebarItems} collapsed={false} onToggle={noop} />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <StartupWorkflows workflows={demoWorkflows} onToggle={noop} onSave={noop} />
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <SlashCommands
                  open={slashOpen}
                  onClose={() => setSlashOpen(false)}
                  commands={demoSlashCommands}
                />
                <button
                  onClick={() => setSlashOpen(!slashOpen)}
                  style={{
                    marginTop: 8,
                    padding: '4px 10px',
                    fontSize: 10,
                    cursor: 'pointer',
                    background: 'var(--arix-bg-surface)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  {slashOpen ? 'Close' : 'Open'} Slash Commands
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <QuickLook open={quickLookOpen} onClose={() => setQuickLookOpen(false)} />
                <button
                  onClick={() => setQuickLookOpen(!quickLookOpen)}
                  style={{
                    marginTop: 8,
                    padding: '4px 10px',
                    fontSize: 10,
                    cursor: 'pointer',
                    background: 'var(--arix-bg-surface)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  {quickLookOpen ? 'Close' : 'Open'} Quick Look
                </button>
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <SpotlightSearch open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
                <button
                  onClick={() => setSpotlightOpen(!spotlightOpen)}
                  style={{
                    marginTop: 8,
                    padding: '4px 10px',
                    fontSize: 10,
                    cursor: 'pointer',
                    background: 'var(--arix-bg-surface)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  {spotlightOpen ? 'Close' : 'Open'} Spotlight
                </button>
              </div>
              <div
                style={{
                  background: 'var(--arix-bg-elevated)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 12,
                  padding: 12,
                  flex: 1,
                  minWidth: 200
                }}
              >
                <GlobalCommandPalette
                  open={premiumPaletteOpen}
                  onClose={() => setPremiumPaletteOpen(false)}
                  commands={demoPaletteCommands}
                />
                <button
                  onClick={() => setPremiumPaletteOpen(!premiumPaletteOpen)}
                  style={{
                    marginTop: 8,
                    padding: '4px 10px',
                    fontSize: 10,
                    cursor: 'pointer',
                    background: 'var(--arix-bg-surface)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  {premiumPaletteOpen ? 'Close' : 'Open'} Premium Palette
                </button>
              </div>
            </div>

            <div
              style={{
                background: 'var(--arix-bg-elevated)',
                border: '1px solid var(--arix-border)',
                borderRadius: 12,
                padding: 12
              }}
            >
              <KeyboardFirstUI
                shortcuts={[
                  { key: '⌘K', label: 'Search', action: noop },
                  { key: '⌘P', label: 'Quick Open', action: noop },
                  { key: '⌘B', label: 'Toggle Sidebar', action: noop }
                ]}
              >
                <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                  Keyboard-first navigation wrapper connected
                </span>
              </KeyboardFirstUI>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
