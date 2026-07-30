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
  Settings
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
      label: 'Duplicates & Blacklist',
      icon: GitMerge,
      action: () => setActiveModule('dedupe'),
      isActive: (mod) => mod === 'dedupe'
    },
    {
      id: 'automations',
      label: 'Automations',
      icon: Zap,
      action: () => setActiveModule('automations'),
      isActive: (mod) => mod === 'automations'
    },
    {
      id: 'jobs',
      label: 'Jobs & Logs',
      icon: List,
      action: () => setActiveModule('jobs'),
      isActive: (mod) => mod === 'jobs'
    },
    {
      id: 'reports',
      label: 'Reports & Metrics',
      icon: BarChart3,
      action: () => setActiveModule('reports'),
      isActive: (mod) => mod === 'reports'
    },
    {
      id: 'email-accounts',
      label: 'Email Accounts',
      icon: Mail,
      action: () => setActiveModule('email-accounts'),
      isActive: (mod) => mod === 'email-accounts'
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      action: () => setActiveModule('settings'),
      isActive: (mod) => mod === 'settings'
    }
  ]

  const width = 56 // Permanent fixed width for icon-only sidebar

  return (
    <div
      className="arix-sidebar"
      style={{
        width,
        transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        padding: '12px 8px',
        gap: 6,
        background: 'rgba(13, 10, 27, 0.95)',
        borderRight: '1px solid var(--arix-border)',
        height: '100%',
        boxSizing: 'border-box',
        overflowX: 'hidden'
      }}
    >
      {/* Sidebar Items - Icon-only, permanent tooltips */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((item) => {
          const Icon = item.icon
          const active = item.isActive(activeModule)

          return (
            <button
              key={item.id}
              onClick={item.action}
              title={item.label} // Permanent tooltip as requested
              aria-label={item.label} // Accessible label
              style={{
                height: 38,
                borderRadius: 8,
                border: 'none',
                background: active ? 'var(--arix-accent)' : 'transparent',
                color: active ? '#ffffff' : 'var(--arix-text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 10px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: active ? '0 4px 12px rgba(99, 102, 241, 0.3)' : 'none',
                width: '100%',
                textAlign: 'center',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.background = 'var(--arix-bg-hover)'
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.background = 'transparent'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 18
                }}
              >
                <Icon size={16} />
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
