import React from 'react'
import {
  Search,
  Command,
  Mail,
  Briefcase,
  FileText,
  GitBranch,
  HardDrive,
  Plus,
  Folder,
  File,
  ArrowRight,
  Activity,
  Globe,
  Users as UsersIcon,
  Search as SearchIcon,
  Sparkles,
  Copy,
  Mail as MailIcon,
  Play,
  LineChart,
  Settings,
  Link2,
  Server
} from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import { useEffect, useState } from 'react'

export const SystemMonitor: React.FC = () => {
  const [stats, setStats] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const s = await (window as any).arix?.getSystemStats?.()
        if (s) {
          setStats(s)
          setError(null)
        } else {
          setError('System stats not available')
        }
      } catch (e) {
        setError('System monitoring not implemented')
      }
    }
    fetchStats()
  }, [])

  if (error) {
    return (
      <div style={{ padding: 16, textAlign: 'center', color: '#a09cbb' }}>
        <p style={{ margin: 0, fontSize: 14 }}>🛠️ System monitoring coming soon</p>
        <p style={{ margin: '8px 0 0 0', fontSize: 12 }}>Track resource usage in future updates</p>
      </div>
    )
  }

  if (!stats) return <div style={{ padding: 12, color: '#8b5cf6' }}>Loading system data...</div>

  const usedMem = stats.totalMem - stats.freeMem
  const memPercent = Math.round((usedMem / stats.totalMem) * 100)
  const cpuModel = stats.cpus[0]?.model || 'Unknown CPU'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Globe size={18} color="#f59e0b" />
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
              marginBottom: 4
            }}
          >
            <span style={{ color: '#e2e0ed' }}>CPU Usage</span>
            <span style={{ color: '#a09cbb' }}>{stats.loadAvg?.[0]?.toFixed(2) || '0'}%</span>
          </div>
          <div
            style={{
              height: 4,
              background: 'rgba(255,255,255,0.1)',
              borderRadius: 2,
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.min((stats.loadAvg?.[0] || 0) * 10, 100)}%`,
                background: '#f59e0b'
              }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Server size={18} color="#8b5cf6" />
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
              marginBottom: 4
            }}
          >
            <span style={{ color: '#e2e0ed' }}>Memory (RAM)</span>
            <span style={{ color: '#a09cbb' }}>{memPercent}%</span>
          </div>
          <div
            style={{
              height: 4,
              background: 'rgba(255,255,255,0.1)',
              borderRadius: 2,
              overflow: 'hidden'
            }}
          >
            <div style={{ height: '100%', width: `${memPercent}%`, background: '#8b5cf6' }} />
          </div>
        </div>
      </div>

      <div style={{ fontSize: 11, color: '#a09cbb', textAlign: 'right', marginTop: 4 }}>
        {cpuModel} ({stats.cpus?.length || 0} Cores)
      </div>
    </div>
  )
}

interface Integration {
  icon: React.ReactNode
  label: string
  color: string
  connected: boolean
  module: string
}

export const DashboardPanel: React.FC = () => {
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen)
  const setActiveModule = useUIStore((s) => s.setActiveModule)
  const [recentActivity] = useState<any[]>([])
  const [systemStats, setSystemStats] = useState({
    totalLeads: 0,
    activeCampaigns: 0,
    runningJobs: 0,
    connectedIntegrations: 0
  })

  useEffect(() => {
    const loadStats = async () => {
      try {
        // @ts-ignore
        const leadsList = (await window.electron?.ipcRenderer.invoke('leads:list')) || []
        // @ts-ignore
        const emailsList = (await window.electron?.ipcRenderer.invoke('email-accounts:list')) || []
        // @ts-ignore
        const jobsList = (await window.electron?.ipcRenderer.invoke('jobs:list')) || []

        setSystemStats({
          totalLeads: leadsList.length,
          activeCampaigns: emailsList.length > 0 ? 1 : 0,
          runningJobs: jobsList.filter((j: any) => j.status === 'queued').length,
          connectedIntegrations: emailsList.length
        })
      } catch (e) {
        console.error(e)
      }
    }
    loadStats()
  }, [])

  // Core features available to launch from dashboard
  const coreFeatures = [
    {
      icon: <Globe size={28} color="#3b82f6" />,
      label: 'Browser',
      description: 'Browse & search web',
      module: 'browser',
      color: '#3b82f6'
    },
    {
      icon: <UsersIcon size={28} color="#10b981" />,
      label: 'Lead CRM',
      description: 'Manage your pipeline',
      module: 'leads',
      color: '#10b981'
    },
    {
      icon: <SearchIcon size={28} color="#8b5cf6" />,
      label: 'Discovery',
      description: 'Find & crawl businesses',
      module: 'discovery',
      color: '#8b5cf6'
    },
    {
      icon: <Sparkles size={28} color="#f59e0b" />,
      label: 'Enrichment',
      description: 'Extract & score leads',
      module: 'enrichment',
      color: '#f59e0b'
    },
    {
      icon: <Copy size={28} color="#ef4444" />,
      label: 'Dedupe',
      description: 'Clean duplicates & blocklists',
      module: 'dedupe',
      color: '#ef4444'
    },
    {
      icon: <MailIcon size={28} color="#06b6d4" />,
      label: 'Email & Campaigns',
      description: 'Send campaigns & follow-ups',
      module: 'campaigns',
      color: '#06b6d4'
    },
    {
      icon: <Play size={28} color="#84cc16" />,
      label: 'Automations',
      description: 'Build workflows',
      module: 'automations',
      color: '#84cc16'
    },
    {
      icon: <Activity size={28} color="#f97316" />,
      label: 'Jobs & Activity',
      description: 'Background job status',
      module: 'jobs',
      color: '#f97316'
    },
    {
      icon: <LineChart size={28} color="#ec4899" />,
      label: 'Reports',
      description: 'Analytics & insights',
      module: 'reports',
      color: '#ec4899'
    },
    {
      icon: <Settings size={28} color="#64748b" />,
      label: 'Settings',
      description: 'Configure integrations',
      module: 'settings',
      color: '#64748b'
    }
  ]

  // Third-party integrations (available to connect in settings)
  const integrations: Integration[] = [
    {
      icon: <Mail size={24} />,
      label: 'Gmail',
      color: '#EA4335',
      connected: false,
      module: 'email-accounts'
    },
    {
      icon: <Briefcase size={24} />,
      label: 'LinkedIn',
      color: '#0A66C2',
      connected: false,
      module: 'settings'
    },
    {
      icon: <FileText size={24} />,
      label: 'Notion',
      color: '#FFFFFF',
      connected: false,
      module: 'settings'
    },
    {
      icon: <GitBranch size={24} />,
      label: 'GitHub',
      color: '#FFFFFF',
      connected: false,
      module: 'settings'
    },
    {
      icon: <HardDrive size={24} />,
      label: 'Google Drive',
      color: '#F4B400',
      connected: false,
      module: 'settings'
    },
    {
      icon: <Plus size={24} />,
      label: 'Add More',
      color: '#a09cbb',
      connected: false,
      module: 'settings'
    }
  ]

  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        overflowY: 'auto',
        background: 'linear-gradient(to bottom, #110e25 0%, #1a1638 50%, #0d0a1b 100%)',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '40px 24px',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      {/* Hero Section */}
      <div style={{ textAlign: 'center', marginTop: '4vh', marginBottom: '32px' }}>
        <h1
          style={{
            fontSize: '32px',
            fontWeight: 600,
            margin: '0 0 8px 0',
            letterSpacing: '-0.5px'
          }}
        >
          Welcome to Arix
        </h1>
        <p style={{ color: '#a09cbb', margin: 0, fontSize: '16px' }}>
          Your all-in-one lead generation & outreach platform
        </p>
      </div>

      {/* Search Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: '600px',
          background: 'rgba(30, 26, 47, 0.6)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          padding: '12px 16px',
          marginBottom: '48px',
          boxShadow: '0 4px 24px rgba(0, 0, 0, 0.2)'
        }}
      >
        <Search size={18} color="#a09cbb" style={{ marginRight: '12px' }} />
        <input
          type="text"
          placeholder="Search the web or type a command..."
          onClick={() => setCommandPaletteOpen(true)}
          readOnly
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            color: '#fff',
            fontSize: '15px',
            outline: 'none',
            cursor: 'pointer'
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'rgba(255,255,255,0.1)',
            padding: '4px 8px',
            borderRadius: '6px',
            color: '#a09cbb',
            fontSize: '12px',
            fontWeight: 500
          }}
        >
          <Command size={12} /> K
        </div>
      </div>

      {/* Core Workspaces (Primary Features) */}
      <div style={{ width: '100%', maxWidth: '1200px', marginBottom: '48px' }}>
        <h2 style={{ fontSize: '18px', margin: '0 0 24px 0', color: '#e2e0ed' }}>
          Core Workspaces
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '16px'
          }}
        >
          {coreFeatures.map((feature, i) => (
            <div
              key={i}
              onClick={() => setActiveModule(feature.module as any)}
              style={{
                background: 'rgba(30, 26, 47, 0.6)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '12px',
                padding: '20px',
                cursor: 'pointer',
                transition: 'transform 0.2s, background 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'scale(1.02)'
                e.currentTarget.style.background = 'rgba(40, 36, 67, 0.8)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'scale(1)'
                e.currentTarget.style.background = 'rgba(30, 26, 47, 0.6)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '12px',
                    background: `${feature.color}20`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {feature.icon}
                </div>
                <div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: 600 }}>
                    {feature.label}
                  </h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#a09cbb' }}>
                    {feature.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Integrations Section */}
      <div style={{ width: '100%', maxWidth: '1200px', marginBottom: '48px' }}>
        <h2 style={{ fontSize: '18px', margin: '0 0 24px 0', color: '#e2e0ed' }}>
          Integrations{' '}
          <span style={{ fontSize: '14px', color: '#a09cbb', fontWeight: 'normal' }}>
            (Connect in Settings)
          </span>
        </h2>
        <div
          style={{
            display: 'flex',
            gap: '16px',
            flexWrap: 'wrap',
            justifyContent: 'flex-start'
          }}
        >
          {integrations.map((integration, i) => (
            <div
              key={i}
              onClick={() => setActiveModule(integration.module as any)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                opacity: integration.connected ? 1 : 0.7
              }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  background: 'rgba(30, 26, 47, 0.8)',
                  backdropFilter: 'blur(12px)',
                  border: integration.connected
                    ? '2px solid #10b981'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'transform 0.2s',
                  position: 'relative'
                }}
                onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
                onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                <span style={{ color: integration.color }}>{integration.icon}</span>
                {!integration.connected && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '4px',
                      right: '4px',
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      background: '#6b7280'
                    }}
                  />
                )}
                {integration.connected && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '4px',
                      right: '4px',
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      background: '#10b981'
                    }}
                  />
                )}
              </div>
              <span style={{ fontSize: '13px', color: '#e2e0ed', fontWeight: 500 }}>
                {integration.label}
              </span>
              {!integration.connected && (
                <span style={{ fontSize: '11px', color: '#6b7280' }}>Not connected</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Activity & Status Cards */}
      <div
        style={{
          display: 'flex',
          gap: '24px',
          width: '100%',
          maxWidth: '1200px',
          flexWrap: 'wrap',
          marginBottom: '32px'
        }}
      >
        <Card title="Recent Activity">
          {recentActivity.length === 0 ? (
            <EmptyState
              icon={<Activity size={32} color="#6b7280" />}
              title="No activity yet"
              description="Start using Arix to see your recent work here"
            />
          ) : (
            recentActivity.map((item, i) => (
              <ActivityItem key={i} title={item.title} time={item.time} color={item.color} />
            ))
          )}
        </Card>

        <Card title="Continue Where You Left Off">
          {recentActivity.filter((a) => a.type === 'file').length === 0 ? (
            <EmptyState
              icon={<File size={32} color="#6b7280" />}
              title="No recent files"
              description="Open files to continue working on them later"
            />
          ) : (
            recentActivity
              .filter((a) => a.type === 'file')
              .map((item, i) => (
                <FileItem
                  key={i}
                  title={item.title}
                  time={item.time}
                  color={item.color}
                  onClick={() => setActiveModule('files')}
                />
              ))
          )}
        </Card>

        <Card title="Quick Links (Configure in Settings)">
          <div onClick={() => setActiveModule('settings')} style={{ cursor: 'pointer' }}>
            <LinkItem
              title="Manage Integrations"
              icon={Link2}
              color="#8b5cf6"
              description="Connect Gmail, GitHub, and more"
            />
          </div>
          <div onClick={() => setActiveModule('settings')} style={{ cursor: 'pointer' }}>
            <LinkItem
              title="Configure Quick Links"
              icon={Settings}
              color="#6b728b"
              description="Add your frequently used workspaces"
            />
          </div>
        </Card>

        <Card title="System Status">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <StatItem label="Total Leads" value={systemStats.totalLeads} color="#10b981" />
            <StatItem
              label="Active Campaigns"
              value={systemStats.activeCampaigns}
              color="#3b82f6"
            />
            <StatItem label="Running Jobs" value={systemStats.runningJobs} color="#f59e0b" />
            <StatItem
              label="Connected Integrations"
              value={systemStats.connectedIntegrations}
              color="#8b5cf6"
            />
          </div>
        </Card>
      </div>
    </div>
  )
}

// Subcomponents for the dashboard to keep it clean

const Card: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div
    style={{
      flex: 1,
      minWidth: 'min(300px, 100%)',
      background: 'rgba(22, 19, 36, 0.7)',
      backdropFilter: 'blur(16px)',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      borderRadius: '16px',
      padding: '20px',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
    }}
  >
    <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', fontWeight: 600, color: '#ffffff' }}>
      {title}
    </h3>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>{children}</div>
  </div>
)

export const ProjectItem: React.FC<{
  title: string
  time: string
  color: string
  onClick?: () => void
}> = ({ title, time, color, onClick }) => (
  <div
    onClick={onClick}
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 0',
      cursor: 'pointer',
      transition: 'opacity 0.2s'
    }}
    onMouseOver={(e) => (e.currentTarget.style.opacity = '0.8')}
    onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <Folder size={18} color={color} />
      <span style={{ fontSize: '14px', color: '#e2e0ed', fontWeight: 500 }}>{title}</span>
    </div>
    <span style={{ fontSize: '12px', color: '#a09cbb' }}>{time}</span>
  </div>
)

const FileItem: React.FC<{ title: string; time: string; color: string; onClick?: () => void }> = ({
  title,
  time,
  color,
  onClick
}) => (
  <div
    onClick={onClick}
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 0',
      cursor: 'pointer',
      transition: 'opacity 0.2s'
    }}
    onMouseOver={(e) => (e.currentTarget.style.opacity = '0.8')}
    onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <File size={18} color={color} />
      <span style={{ fontSize: '14px', color: '#e2e0ed', fontWeight: 500 }}>{title}</span>
    </div>
    <span style={{ fontSize: '12px', color: '#a09cbb' }}>{time}</span>
  </div>
)

const LinkItem: React.FC<{
  title: string
  icon: any
  color: string
  description?: string
  onClick?: () => void
}> = ({ title, icon: Icon, color, description, onClick }) => (
  <div
    onClick={onClick}
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 0',
      cursor: 'pointer',
      transition: 'opacity 0.2s'
    }}
    onMouseOver={(e) => (e.currentTarget.style.opacity = '0.8')}
    onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <Icon size={18} color={color} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: '14px', color: '#e2e0ed', fontWeight: 500 }}>{title}</span>
        {description && <span style={{ fontSize: '11px', color: '#a09cbb' }}>{description}</span>}
      </div>
    </div>
    <ArrowRight size={16} color="#a09cbb" style={{ marginLeft: 'auto' }} />
  </div>
)

const EmptyState: React.FC<{ icon: React.ReactNode; title: string; description: string }> = ({
  icon,
  title,
  description
}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
      textAlign: 'center',
      background: 'rgba(255,255,255,0.02)',
      borderRadius: '12px',
      border: '1px dashed rgba(255,255,255,0.08)',
      width: '100%'
    }}
  >
    <div style={{ marginBottom: '8px', opacity: 0.7 }}>{icon}</div>
    <div style={{ fontSize: '13px', fontWeight: 500, color: '#e2e0ed', marginBottom: '4px' }}>
      {title}
    </div>
    <div style={{ fontSize: '11px', color: '#a09cbb' }}>{description}</div>
  </div>
)

const ActivityItem: React.FC<{ title: string; time: string; color: string }> = ({
  title,
  time,
  color
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 0',
      borderBottom: '1px solid rgba(255,255,255,0.03)',
      width: '100%'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
      <div
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: color,
          flexShrink: 0
        }}
      />
      <span
        style={{
          fontSize: '13px',
          color: '#e2e0ed',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}
      >
        {title}
      </span>
    </div>
    <span style={{ fontSize: '11px', color: '#a09cbb', flexShrink: 0 }}>{time}</span>
  </div>
)

const StatItem: React.FC<{ label: string; value: number | string; color: string }> = ({
  label,
  value,
  color
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '6px 0',
      width: '100%'
    }}
  >
    <span style={{ fontSize: '13px', color: '#a09cbb' }}>{label}</span>
    <span style={{ fontSize: '14px', fontWeight: 600, color: color }}>{value}</span>
  </div>
)
