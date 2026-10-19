import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  MessageSquare,
  Bell,
  Settings,
  CheckCircle,
  AlertTriangle,
  Plus,
  Trash2
} from 'lucide-react'
import { PanelCard } from '../../components/shared/PanelCard'
import { PanelSection } from '../../components/shared/PanelSection'
import { EmptyState } from '../../components/shared/EmptyState'
import { SkeletonRows } from '../../components/shared/Skeleton'

interface SlackWebhookConfig {
  id: string
  eventType: string
  channel: string
  webhookUrl: string
  isActive: boolean
  createdAt: number
}

interface SlackNotification {
  id: string
  eventType: string
  channel: string
  message: string
  timestamp: number
  status: 'sent' | 'failed' | 'pending'
}

interface SlackConfigState {
  webhooks: SlackWebhookConfig[]
  notifications: SlackNotification[]
  totalCount: number
  activeWebhookCount: number
}

export const SlackNotificationsPanel: React.FC = () => {
  const [config, setConfig] = useState<SlackConfigState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [isAddingWebhook, setIsAddingWebhook] = useState(false)

  const fetchData = async () => {
    try {
      setError(null)
      const res = await (window as any).electron?.ipcRenderer.invoke('slack:listWebhooks')

      const webhooks: SlackWebhookConfig[] = res?.webhooks || []
      const notifications: SlackNotification[] = res?.notifications || []
      const totalCount = notifications.length
      const activeWebhookCount = webhooks.filter((w: SlackWebhookConfig) => w.isActive).length

      setConfig({ webhooks, notifications, totalCount, activeWebhookCount })
    } catch (e: any) {
      setError(e.message || 'Failed to load Slack notification data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleTestNotification = async () => {
    setIsTesting(true)
    try {
      const res = await (window as any).electron?.ipcRenderer.invoke('slack:testNotification')
      if (res?.success) {
        toast.success('Test notification sent successfully!')
      } else {
        toast.error(res?.error || 'Test notification failed')
      }
    } catch (e: any) {
      toast.error('Test notification error: ' + e.message)
    } finally {
      setIsTesting(false)
    }
  }

  const handleAddWebhook = async () => {
    setIsAddingWebhook(true)
    try {
      const res = await (window as any).electron?.ipcRenderer.invoke('slack:addWebhook', {
        eventType: 'message',
        channel: '#general',
        webhookUrl: '',
        isActive: true
      })
      if (res?.success) {
        toast.success('Webhook added successfully!')
        fetchData()
      } else {
        toast.error(res?.error || 'Failed to add webhook')
      }
    } catch (e: any) {
      toast.error('Failed to add webhook: ' + e.message)
    } finally {
      setIsAddingWebhook(false)
    }
  }

  const handleDeleteWebhook = async (id: string) => {
    try {
      const res = await (window as any).electron?.ipcRenderer.invoke('slack:deleteWebhook', { id })
      if (res?.success) {
        toast.success('Webhook removed successfully!')
        fetchData()
      } else {
        toast.error(res?.error || 'Failed to remove webhook')
      }
    } catch (e: any) {
      toast.error('Failed to remove webhook: ' + e.message)
    }
  }

  const handleToggleWebhook = async (id: string) => {
    try {
      const webhook = config?.webhooks.find((w) => w.id === id)
      if (!webhook) return
      const res = await (window as any).electron?.ipcRenderer.invoke('slack:updateWebhook', {
        id,
        updateData: { isActive: !webhook.isActive }
      })
      if (res?.success) {
        toast.success(`Webhook ${webhook.isActive ? 'deactivated' : 'activated'} successfully!`)
        fetchData()
      } else {
        toast.error(res?.error || 'Failed to update webhook')
      }
    } catch (e: any) {
      toast.error('Failed to update webhook: ' + e.message)
    }
  }

  if (isLoading) {
    return (
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <PanelCard>
          <SkeletonRows count={4} height={20} />
        </PanelCard>
        <PanelCard>
          <SkeletonRows count={3} height={16} />
        </PanelCard>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <PanelCard>
          <EmptyState
            icon={<AlertTriangle size={32} />}
            title="Failed to load Slack notifications"
            description={error}
            actionLabel="Retry"
            onAction={fetchData}
          />
        </PanelCard>
      </div>
    )
  }

  if (!config || config.webhooks.length === 0) {
    return (
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <PanelCard>
          <EmptyState
            icon={<Bell size={32} />}
            title="No Slack notification configs"
            description="Set up your first Slack webhook to start receiving notifications from Arix."
            actionLabel="Add Webhook"
            onAction={handleAddWebhook}
          />
        </PanelCard>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
            Slack Notifications
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            Manage Slack webhook configurations and notification delivery
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleTestNotification}
            disabled={isTesting}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'rgba(30, 26, 47, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500
            }}
          >
            <MessageSquare size={14} /> Test Notification
          </button>
          <button
            onClick={handleAddWebhook}
            disabled={isAddingWebhook}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'var(--arix-accent)',
              border: 'none',
              color: 'var(--arix-on-accent)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)'
            }}
          >
            <Plus size={14} /> Add Webhook
          </button>
        </div>
      </div>

      <PanelCard>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          <PanelSection title="Total Notifications" icon={<Bell size={14} />}>
            <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
              {config.totalCount}
            </div>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 4 }}>
              All-time notification count
            </div>
          </PanelSection>
          <PanelSection title="Active Webhooks" icon={<CheckCircle size={14} />}>
            <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--arix-success)' }}>
              {config.activeWebhookCount}
            </div>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 4 }}>
              Of {config.webhooks.length} total webhooks
            </div>
          </PanelSection>
          <PanelSection title="Recent Notifications" icon={<MessageSquare size={14} />}>
            <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--arix-accent-2)' }}>
              {config.notifications.slice(-5).length}
            </div>
            <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 4 }}>
              Last 5 notifications
            </div>
          </PanelSection>
        </div>
      </PanelCard>

      <PanelCard>
        <PanelSection title="Notification Configs" icon={<Settings size={14} />}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {config.webhooks.map((webhook) => (
              <div
                key={webhook.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.04)',
                  borderRadius: 8,
                  transition: 'border-color 0.2s'
                }}
                onMouseOver={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)')}
                onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)')}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}
                >
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: webhook.isActive
                        ? 'var(--arix-success)'
                        : 'var(--arix-text-tertiary)',
                      flexShrink: 0,
                      boxShadow: webhook.isActive ? '0 0 6px rgba(34,197,94,0.5)' : 'none'
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--arix-text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {webhook.eventType}
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        color: 'var(--arix-text-secondary)',
                        marginTop: 2,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {webhook.channel}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span
                    style={{
                      fontSize: 9,
                      padding: '2px 7px',
                      borderRadius: 4,
                      background: webhook.isActive
                        ? 'rgba(34,197,94,0.1)'
                        : 'rgba(107,114,128,0.1)',
                      color: webhook.isActive ? 'var(--arix-success)' : 'var(--arix-text-tertiary)',
                      fontWeight: 700
                    }}
                  >
                    {webhook.isActive ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                  <button
                    onClick={() => handleToggleWebhook(webhook.id)}
                    style={{
                      padding: '4px 8px',
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      color: 'var(--arix-text-secondary)',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 10
                    }}
                  >
                    {webhook.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => handleDeleteWebhook(webhook.id)}
                    style={{
                      padding: '4px 8px',
                      background: 'rgba(239,68,68,0.08)',
                      border: '1px solid rgba(239,68,68,0.15)',
                      color: 'var(--arix-danger)',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 10
                    }}
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </PanelSection>
      </PanelCard>

      {config.notifications.length > 0 && (
        <PanelCard>
          <PanelSection title="Recent Notifications" icon={<MessageSquare size={14} />}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {config.notifications
                .slice(-10)
                .reverse()
                .map((notif) => (
                  <div
                    key={notif.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      background: 'rgba(255,255,255,0.01)',
                      borderRadius: 6,
                      border: '1px solid rgba(255,255,255,0.03)'
                    }}
                  >
                    {notif.status === 'sent' ? (
                      <CheckCircle size={12} color="var(--arix-success)" />
                    ) : notif.status === 'failed' ? (
                      <AlertTriangle size={12} color="var(--arix-danger)" />
                    ) : (
                      <Bell size={12} color="var(--arix-text-secondary)" />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{ fontSize: 11, fontWeight: 500, color: 'var(--arix-text-primary)' }}
                      >
                        {notif.eventType}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                        {notif.channel} · {notif.message}
                      </div>
                    </div>
                    <span
                      style={{ fontSize: 9, color: 'var(--arix-text-secondary)', flexShrink: 0 }}
                    >
                      {new Date(notif.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
            </div>
          </PanelSection>
        </PanelCard>
      )}
    </div>
  )
}
