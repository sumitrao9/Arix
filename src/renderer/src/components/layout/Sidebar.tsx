import React from 'react'
import {
  Home,
  Globe,
  Users,
  Search,
  Sparkles,
  Send,
  GitMerge,
  Zap,
  List,
  BarChart3,
  Mail,
  Settings,
  FolderOpen,
  Puzzle
} from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import { ModuleName } from '../../../../shared/types'

interface SidebarItem {
  id: string
  label: string
  icon: any
  action: () => void
  isActive: (activeModule: ModuleName) => boolean
}

export const Sidebar: React.FC = () => {
  const { activeModule, setActiveModule } = useUIStore() as any

  const items: SidebarItem[] = [
    {
      id: 'home',
      label: 'Workspace / Home',
      icon: Home,
      action: () => setActiveModule('home'),
      isActive: (mod) => mod === 'home'
    },
    {
      id: 'browser',
      label: 'Browser',
      icon: Globe,
      action: () => setActiveModule('browser'),
      isActive: (mod) => mod === 'browser'
    },
    {
      id: 'leads',
      label: 'Leads / CRM',
      icon: Users,
      action: () => setActiveModule('leads'),
      isActive: (mod) => mod === 'leads'
    },
    {
      id: 'discovery',
      label: 'Discovery & Crawler',
      icon: Search,
      action: () => setActiveModule('discovery'),
      isActive: (mod) => mod === 'discovery'
    },
    {
      id: 'enrichment',
      label: 'Enrichment',
      icon: Sparkles,
      action: () => setActiveModule('enrichment'),
      isActive: (mod) => mod === 'enrichment'
    },
    {
      id: 'campaigns',
      label: 'Outreach Campaigns',
      icon: Send,
      action: () => setActiveModule('campaigns'),
      isActive: (mod) => mod === 'campaigns'
    },
    {
      id: 'dedupe',
      label: 'AI Deduplication',
      icon: GitMerge,
      action: () => setActiveModule('dedupe'),
      isActive: (mod) => mod === 'dedupe'
    },
    {
      id: 'automations',
      label: 'Visual Automations',
      icon: Zap,
      action: () => setActiveModule('automations'),
      isActive: (mod) => mod === 'automations'
    },
    {
      id: 'jobs',
      label: 'Job Scheduler',
      icon: List,
      action: () => setActiveModule('jobs'),
      isActive: (mod) => mod === 'jobs'
    },
    {
      id: 'reports',
      label: 'Analytics & Reports',
      icon: BarChart3,
      action: () => setActiveModule('reports'),
      isActive: (mod) => mod === 'reports'
    },
    {
      id: 'email-accounts',
      label: 'Smart Inbox',
      icon: Mail,
      action: () => setActiveModule('email-accounts'),
      isActive: (mod) => mod === 'email-accounts'
    },
    {
      id: 'assets',
      label: 'Asset Manager',
      icon: FolderOpen,
      action: () => setActiveModule('assets'),
      isActive: (mod) => mod === 'assets'
    },
    {
      id: 'plugins',
      label: 'Plugin Marketplace',
      icon: Puzzle,
      action: () => setActiveModule('plugins'),
      isActive: (mod) => mod === 'plugins'
    },
    {
      id: 'git',
      label: 'Version Control (Git)',
      icon: GitMerge,
      action: () => setActiveModule('git'),
      isActive: (mod) => mod === 'git'
    },
    {
      id: 'settings',
      label: 'Settings & Themes',
      icon: Settings,
      action: () => setActiveModule('settings'),
      isActive: (mod) => mod === 'settings'
    }
  ]

  return (
    <div
      className="arix-sidebar"
      style={{
        width: 56,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        padding: '12px 8px',
        gap: 4,
        background: 'rgba(13, 10, 27, 0.95)',
        borderRight: '1px solid var(--arix-border)',
        height: '100%',
        boxSizing: 'border-box',
        overflowX: 'hidden',
        overflowY: 'auto'
      }}
    >
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((item) => {
          const Icon = item.icon
          const active = item.isActive(activeModule)

          return (
            <button
              key={item.id}
              onClick={item.action}
              title={item.label}
              aria-label={item.label}
              style={{
                height: 36,
                borderRadius: 8,
                border: 'none',
                background: active ? 'var(--arix-accent)' : 'transparent',
                color: active ? '#ffffff' : 'var(--arix-text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 10px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: active ? '0 4px 12px rgba(99, 102, 241, 0.3)' : 'none',
                width: '100%',
                flexShrink: 0
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.background = 'var(--arix-bg-hover)'
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.background = 'transparent'
              }}
            >
              <Icon size={16} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
