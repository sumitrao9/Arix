import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  GlobeAltIcon,
  ChatBubbleLeftEllipsisIcon,
  ArrowPathIcon,
  PlusIcon,
  TrashIcon,
  PlayIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Kind = 'webhook' | 'slack' | 'retry'

interface Rule {
  id: string
  kind: Kind
  title: string
  subtitle: string
  active: boolean
  raw: any
}

// A webhook, a Slack notification hook, and a retry policy are all "a rule
// that fires automatically when something happens" — one list, one on/off
// switch per row, one place to look for "what's automated right now."
export const AutomationConfigPanel: React.FC = () => {
  const [webhooks, setWebhooks] = useState<any[]>([])
  const [slackWebhooks, setSlackWebhooks] = useState<any[]>([])
  const [retryPolicies, setRetryPolicies] = useState<any[]>([])
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [kind, setKind] = useState<Kind>('webhook')
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [webhookRes, slackRes, retryRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('webhooks:list'),
        window.electron?.ipcRenderer.invoke('slack:listWebhooks'),
        window.electron?.ipcRenderer.invoke('retry-policies:list')
      ])
      setWebhooks(webhookRes?.success ? webhookRes.webhooks || [] : webhookRes?.webhooks || [])
      setSlackWebhooks(slackRes?.webhooks || [])
      setRetryPolicies(retryRes?.success ? retryRes.policies || [] : [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const rules: Rule[] = useMemo(() => {
    const w: Rule[] = webhooks.map((h) => ({
      id: h.id,
      kind: 'webhook',
      title: h.name,
      subtitle: h.url,
      active: h.active,
      raw: h
    }))
    const s: Rule[] = slackWebhooks.map((h: any) => ({
      id: h.id,
      kind: 'slack',
      title: `#${h.channel}`,
      subtitle: `on ${h.eventType}`,
      active: h.isActive,
      raw: h
    }))
    const r: Rule[] = retryPolicies.map((p: any) => ({
      id: p.id,
      kind: 'retry',
      title: p.name,
      subtitle: `${p.backoffStrategy}, max ${p.maxRetries} retries`,
      active: p.status === 'active',
      raw: p
    }))
    return [...w, ...s, ...r]
  }, [webhooks, slackWebhooks, retryPolicies])

  const visible = filter === 'all' ? rules : rules.filter((r) => r.kind === filter)

  const handleCreate = async () => {
    try {
      if (kind === 'webhook') {
        if (!name.trim() || !url.trim()) return
        // @ts-ignore
        const res = await window.electron?.ipcRenderer.invoke('webhooks:create', {
          name,
          url,
          events: ['*'],
          method: 'POST'
        })
        if (!res?.success) throw new Error(res?.error)
      } else if (kind === 'slack') {
        if (!url.trim()) return
        // @ts-ignore
        const res = await window.electron?.ipcRenderer.invoke('slack:addWebhook', {
          eventType: 'message',
          channel: name || '#general',
          webhookUrl: url,
          isActive: true
        })
        if (!res?.success) throw new Error(res?.error)
      } else {
        if (!name.trim()) return
        // @ts-ignore
        const res = await window.electron?.ipcRenderer.invoke('retry-policies:create', {
          name,
          maxRetries: 3,
          baseDelay: 1000,
          maxDelay: 30000,
          backoffStrategy: 'exponential',
          circuitBreakerEnabled: true,
          circuitBreakerThreshold: 5
        })
        if (!res?.success) throw new Error(res?.error)
      }
      toast.success('Rule created')
      setShowForm(false)
      setName('')
      setUrl('')
      await load()
    } catch (e: any) {
      toast.error(e.message || 'Failed to create')
    }
  }

  const handleToggle = async (rule: Rule) => {
    if (rule.kind === 'webhook') return // webhooks:test exists, but no direct toggle endpoint
    if (rule.kind === 'slack') {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('slack:updateWebhook', {
        id: rule.id,
        updates: { isActive: !rule.active }
      })
    } else {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('retry-policies:update', {
        policyId: rule.id,
        updates: { status: rule.active ? 'paused' : 'active' }
      })
    }
    await load()
  }

  const handleTest = async (rule: Rule) => {
    if (rule.kind === 'webhook') {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('webhooks:test', { endpointId: rule.id })
      toast.success('Test event sent')
    } else if (rule.kind === 'slack') {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('slack:testNotification')
      toast.success('Test notification sent')
    }
  }

  const handleDelete = async (rule: Rule) => {
    const channel =
      rule.kind === 'webhook'
        ? 'webhooks:delete'
        : rule.kind === 'slack'
          ? 'slack:deleteWebhook'
          : 'retry-policies:delete'
    const payload =
      rule.kind === 'webhook'
        ? { endpointId: rule.id }
        : rule.kind === 'retry'
          ? { policyId: rule.id }
          : { id: rule.id }
    // @ts-ignore
    await window.electron?.ipcRenderer.invoke(channel, payload)
    await load()
  }

  const ICONS: Record<Kind, React.ComponentType<any>> = {
    webhook: GlobeAltIcon,
    slack: ChatBubbleLeftEllipsisIcon,
    retry: ArrowPathIcon
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-arix-text-primary">Automation Config</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Webhooks, Slack alerts, and retry behavior — everything that fires automatically
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Rule
        </button>
      </div>

      <div className="px-6 py-3 border-b border-arix-border flex space-x-2">
        {(
          [
            { id: 'all', label: `All (${rules.length})` },
            { id: 'webhook', label: `Webhooks (${webhooks.length})` },
            { id: 'slack', label: `Slack (${slackWebhooks.length})` },
            { id: 'retry', label: `Retry Policies (${retryPolicies.length})` }
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`text-xs px-3 py-1.5 rounded-full ${
              filter === f.id
                ? 'bg-arix-accent text-arix-on-accent'
                : 'bg-arix-surface text-arix-text-secondary border border-arix-border'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="flex space-x-2">
            {(['webhook', 'slack', 'retry'] as Kind[]).map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`text-xs px-3 py-1.5 rounded-md border capitalize ${kind === k ? 'border-arix-accent text-arix-accent' : 'border-arix-border text-arix-text-secondary'}`}
              >
                {k === 'retry' ? 'Retry Policy' : k}
              </button>
            ))}
          </div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={kind === 'slack' ? 'Slack channel (e.g. #alerts)' : 'Name'}
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          {kind !== 'retry' && (
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={kind === 'slack' ? 'Slack webhook URL' : 'Endpoint URL'}
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          )}
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-2 border border-arix-border rounded-md text-sm font-medium text-arix-text-primary bg-arix-bg"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
            >
              Create
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {visible.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <GlobeAltIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No automation rules yet.</p>
          </div>
        ) : (
          visible.map((rule) => {
            const Icon = ICONS[rule.kind]
            return (
              <div
                key={`${rule.kind}-${rule.id}`}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div className="flex items-center flex-1 min-w-0">
                  <Icon className="h-4 w-4 mr-2 text-arix-text-tertiary flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-arix-text-primary truncate">
                      {rule.title}
                    </p>
                    <p className="text-xs text-arix-text-secondary truncate">{rule.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0 ml-3">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      rule.active
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                        : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                    }`}
                  >
                    {rule.active ? 'active' : 'paused'}
                  </span>
                  {rule.kind !== 'webhook' && (
                    <button
                      onClick={() => handleToggle(rule)}
                      className="text-xs px-2 py-1 rounded border border-arix-border text-arix-text-secondary hover:text-arix-text-primary"
                    >
                      {rule.active ? 'Pause' : 'Activate'}
                    </button>
                  )}
                  {rule.kind !== 'retry' && (
                    <button
                      onClick={() => handleTest(rule)}
                      title="Send test"
                      className="text-arix-text-tertiary hover:text-arix-accent"
                    >
                      <PlayIcon className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(rule)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
