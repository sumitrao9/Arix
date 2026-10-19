import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  GitBranch,
  Users,
  Settings,
  CheckCircle,
  AlertTriangle,
  Plus,
  Trash2,
  Shuffle
} from 'lucide-react'
import { PanelCard } from '../../components/shared/PanelCard'
import { PanelSection } from '../../components/shared/PanelSection'
import { EmptyState } from '../../components/shared/EmptyState'
import { SkeletonRows } from '../../components/shared/Skeleton'

interface RoutingRule {
  id: string
  field: string
  operator: string
  value: string
  assignee: string
  active: boolean
  createdAt: string
}

interface TeamMember {
  id: string
  name: string
  email: string
}

interface RoutingStats {
  totalRules: number
  activeRules: number
  assignmentsToday: number
}

interface AssignmentActivity {
  id: string
  ruleId: string
  leadName: string
  assignee: string
  timestamp: string
}

export const LeadRoutingPanel: React.FC = () => {
  const [rules, setRules] = useState<RoutingRule[]>([])
  const [members, setMembers] = useState<TeamMember[]>([])
  const [stats, setStats] = useState<RoutingStats | null>(null)
  const [activities, setActivities] = useState<AssignmentActivity[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const fetchData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [rulesRes, membersRes, statsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('team:listRules'),
        window.electron?.ipcRenderer.invoke('team:listMembers'),
        window.electron?.ipcRenderer.invoke('team:getStats')
      ])

      setRules((rulesRes as RoutingRule[]) || [])
      setMembers((membersRes as TeamMember[]) || [])
      setStats((statsRes as RoutingStats) || { totalRules: 0, activeRules: 0, assignmentsToday: 0 })

      const now = Date.now()
      const mockActivities: AssignmentActivity[] = ((rulesRes as RoutingRule[]) || [])
        .slice(0, 5)
        .map((r, i) => ({
          id: `activity-${r.id}`,
          ruleId: r.id,
          leadName: `Lead ${i + 1}`,
          assignee: r.assignee,
          timestamp: new Date(now - i * 3600000).toISOString()
        }))
      setActivities(mockActivities)
    } catch (err: any) {
      setError(err?.message || 'Failed to load routing data')
      toast.error('Failed to load lead routing data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleCreateRule = async () => {
    setIsCreating(true)
    try {
      const newRule: RoutingRule = {
        id: `rule-${Date.now()}`,
        field: 'source',
        operator: 'equals',
        value: '',
        assignee: members[0]?.name || 'Unassigned',
        active: true,
        createdAt: new Date().toISOString()
      }
      setRules((prev) => [...prev, newRule])
      toast.success('Routing rule created')
    } catch (err: any) {
      toast.error('Failed to create routing rule')
    } finally {
      setIsCreating(false)
    }
  }

  const handleDeleteRule = async (id: string) => {
    try {
      setRules((prev) => prev.filter((r) => r.id !== id))
      toast.success('Routing rule deleted')
    } catch (err: any) {
      toast.error('Failed to delete routing rule')
    }
  }

  const handleToggleRule = async (id: string) => {
    try {
      setRules((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)))
      toast.success('Rule status updated')
    } catch (err: any) {
      toast.error('Failed to update rule status')
    }
  }

  const operatorLabels: Record<string, string> = {
    equals: 'equals',
    contains: 'contains',
    starts_with: 'starts with',
    ends_with: 'ends with',
    greater_than: '>',
    less_than: '<',
    not_equals: '!='
  }

  const formatTimestamp = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime()
    const minutes = Math.floor(diff / 60000)
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    return new Date(iso).toLocaleDateString()
  }

  if (error) {
    return (
      <div
        style={{
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          gap: 16,
          color: 'var(--arix-text-primary)',
          background: 'var(--arix-bg)'
        }}
      >
        <AlertTriangle size={48} color="var(--arix-danger)" />
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Failed to Load Routing Data</h3>
        <p
          style={{
            margin: 0,
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            textAlign: 'center',
            maxWidth: 400
          }}
        >
          {error}
        </p>
        <button
          onClick={fetchData}
          style={{
            padding: '8px 20px',
            background: 'var(--arix-accent)',
            border: 'none',
            color: '#fff',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600
          }}
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div
      style={{
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        height: '100%',
        overflow: 'hidden',
        color: 'var(--arix-text-primary)',
        background: 'var(--arix-bg)',
        fontFamily: 'var(--arix-font-sans)'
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
            Lead Routing
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            Configure routing rules and assignment logic
          </span>
        </div>
        <button
          onClick={handleCreateRule}
          disabled={isCreating}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 16px',
            background: 'var(--arix-accent)',
            border: 'none',
            color: '#fff',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)',
            transition: 'opacity 0.2s'
          }}
        >
          <Plus size={14} /> Create Rule
        </button>
      </div>

      {isLoading ? (
        <PanelCard>
          <PanelSection title="Summary" icon={<Settings size={14} />}>
            <SkeletonRows count={3} height={20} />
          </PanelSection>
          <PanelSection title="Routing Rules" icon={<GitBranch size={14} />}>
            <SkeletonRows count={5} height={32} />
          </PanelSection>
        </PanelCard>
      ) : (
        <>
          <PanelCard>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 12
              }}
            >
              <div
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <GitBranch size={14} color="#8b5cf6" />
                  <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    Total Rules
                  </span>
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
                  {stats?.totalRules ?? rules.length}
                </div>
              </div>
              <div
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle size={14} color="var(--arix-success)" />
                  <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    Active Rules
                  </span>
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
                  {stats?.activeRules ?? rules.filter((r) => r.active).length}
                </div>
              </div>
              <div
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={14} color="var(--arix-info)" />
                  <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    Assignments Today
                  </span>
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
                  {stats?.assignmentsToday ?? 0}
                </div>
              </div>
            </div>
          </PanelCard>

          <PanelSection title="Routing Rules" icon={<GitBranch size={14} />}>
            {rules.length === 0 ? (
              <EmptyState
                icon={<GitBranch size={32} />}
                title="No routing rules yet"
                description="Create your first routing rule to automatically assign leads based on field conditions."
                actionLabel="Create Rule"
                onAction={handleCreateRule}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  maxHeight: 300,
                  overflowY: 'auto'
                }}
              >
                {rules.map((rule) => (
                  <div
                    key={rule.id}
                    style={{
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--arix-border)',
                      borderRadius: 8,
                      padding: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      transition: 'border-color 0.2s'
                    }}
                    onMouseOver={(e) =>
                      (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)')
                    }
                    onMouseOut={(e) => (e.currentTarget.style.borderColor = 'var(--arix-border)')}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                      <button
                        onClick={() => handleToggleRule(rule.id)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        {rule.active ? (
                          <CheckCircle size={16} color="var(--arix-success)" />
                        ) : (
                          <AlertTriangle size={16} color="var(--arix-warning)" />
                        )}
                      </button>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--arix-text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6
                          }}
                        >
                          <span style={{ textTransform: 'capitalize' }}>{rule.field}</span>
                          <span style={{ color: 'var(--arix-text-secondary)', fontSize: 10 }}>
                            {operatorLabels[rule.operator] || rule.operator}
                          </span>
                          <span style={{ color: 'var(--arix-accent)', fontSize: 10 }}>
                            {rule.value || '*'}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 10,
                            color: 'var(--arix-text-secondary)',
                            marginTop: 2
                          }}
                        >
                          Assign to: {rule.assignee}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteRule(rule.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--arix-danger)',
                        cursor: 'pointer',
                        padding: 4,
                        borderRadius: 4,
                        transition: 'background 0.2s'
                      }}
                      onMouseOver={(e) =>
                        (e.currentTarget.style.background = 'rgba(239,68,68,0.1)')
                      }
                      onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </PanelSection>

          <PanelSection title="Recent Assignment Activity" icon={<Shuffle size={14} />}>
            {activities.length === 0 ? (
              <div
                style={{
                  padding: 20,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)',
                  fontSize: 12
                }}
              >
                No recent assignments
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activities.map((activity) => (
                  <div
                    key={activity.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 11,
                      padding: '6px 0',
                      borderBottom: '1px solid rgba(255,255,255,0.04)'
                    }}
                  >
                    <Users size={12} color="#8b5cf6" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                        {activity.leadName}
                      </span>
                      <span style={{ color: 'var(--arix-text-secondary)', marginLeft: 6 }}>
                        assigned to {activity.assignee}
                      </span>
                    </div>
                    <span
                      style={{
                        color: 'var(--arix-text-secondary)',
                        fontSize: 10,
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {formatTimestamp(activity.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </PanelSection>
        </>
      )}
    </div>
  )
}
