import React, { useState } from 'react'
import { DashboardPanel } from '../dashboard/DashboardPanel'
import { BrowserPanel } from '../browser/BrowserPanel'
import { DiscoveryPanel } from '../discovery/DiscoveryPanel'
import { LeadsPanel } from '../leads/LeadsPanel'
import { CampaignsPanel } from '../campaigns/CampaignsPanel'
import { ReportsPanel } from '../reports/ReportsPanel'
import {
  LayoutDashboard,
  Globe,
  Search,
  Users,
  Mail,
  BarChart3,
  ChevronRight,
  Zap
} from 'lucide-react'

type HomeTab = 'dashboard' | 'browser' | 'scrape' | 'leads' | 'campaigns' | 'reports'

interface HomePanelProps {
  initialTab?: HomeTab
}

const TABS: { id: HomeTab; label: string; icon: React.ReactNode; description: string }[] = [
  {
    id: 'dashboard',
    label: 'Command Center',
    icon: <LayoutDashboard size={14} />,
    description: 'System overview, quick launch & active background workers'
  },
  {
    id: 'browser',
    label: 'Live Browser & Maps',
    icon: <Globe size={14} />,
    description: 'Interactive browser with human-like Google Maps auto-scraper'
  },
  {
    id: 'scrape',
    label: 'Lead Discovery',
    icon: <Search size={14} />,
    description: 'Deep website crawling, search keywords, and site analyzers'
  },
  {
    id: 'leads',
    label: 'Leads & CRM',
    icon: <Users size={14} />,
    description: 'Enriched prospect database, phone/email validation, and scoring'
  },
  {
    id: 'campaigns',
    label: 'Outreach & Drip',
    icon: <Mail size={14} />,
    description: 'Cold email sequences for Web Dev, WhatsApp Bots, and Automation'
  },
  {
    id: 'reports',
    label: 'Performance & ROI',
    icon: <BarChart3 size={14} />,
    description: 'Conversion rates, deliverability metrics, and revenue analytics'
  }
]

export const HomePanel: React.FC<HomePanelProps> = ({ initialTab = 'dashboard' }) => {
  const [activeTab, setActiveTab] = useState<HomeTab>(initialTab)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        background: 'var(--arix-bg)'
      }}
    >
      {/* Visual Pipeline Flow Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '6px 12px',
          borderBottom: '1px solid var(--arix-border)',
          background: 'var(--arix-bg-2)',
          flexShrink: 0,
          overflowX: 'auto'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            marginRight: 8,
            paddingRight: 8,
            borderRight: '1px solid var(--arix-border)'
          }}
        >
          <Zap size={14} color="var(--arix-accent)" />
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
              color: 'var(--arix-text-primary)'
            }}
          >
            Pipeline
          </span>
        </div>

        {TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              title={tab.description}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
                borderRadius: 'var(--arix-radius-sm)',
                border: 'none',
                background: isActive ? 'var(--arix-accent-soft)' : 'transparent',
                color: isActive ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
                fontSize: 11,
                fontWeight: isActive ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {isActive && <ChevronRight size={10} style={{ opacity: 0.6, marginLeft: 2 }} />}
            </button>
          )
        })}
      </div>

      {/* Content Area */}
      <div
        style={{
          flex: 1,
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {activeTab === 'dashboard' && (
          <div style={{ height: '100%', overflow: 'auto' }}>
            <DashboardPanel />
          </div>
        )}
        {activeTab === 'browser' && (
          <div style={{ height: '100%', overflow: 'hidden' }}>
            <BrowserPanel />
          </div>
        )}
        {activeTab === 'scrape' && (
          <div style={{ height: '100%', overflow: 'auto' }}>
            <DiscoveryPanel />
          </div>
        )}
        {activeTab === 'leads' && (
          <div style={{ height: '100%', overflow: 'auto' }}>
            <LeadsPanel />
          </div>
        )}
        {activeTab === 'campaigns' && (
          <div style={{ height: '100%', overflow: 'auto' }}>
            <CampaignsPanel />
          </div>
        )}
        {activeTab === 'reports' && (
          <div style={{ height: '100%', overflow: 'auto' }}>
            <ReportsPanel />
          </div>
        )}
      </div>
    </div>
  )
}
