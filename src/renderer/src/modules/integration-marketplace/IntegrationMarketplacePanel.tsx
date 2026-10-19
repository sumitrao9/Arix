import React, { useState, useEffect, useCallback } from 'react'
import { PuzzlePieceIcon, CheckCircleIcon, TrashIcon, BoltIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

export const IntegrationMarketplacePanel: React.FC = () => {
  const [builtins, setBuiltins] = useState<any[]>([])
  const [connected, setConnected] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null)
  const [webhookUrl, setWebhookUrl] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [builtinsRes, listRes, statsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('integrations:getBuiltins'),
        window.electron?.ipcRenderer.invoke('integrations:list'),
        window.electron?.ipcRenderer.invoke('integrations:getStats')
      ])
      if (builtinsRes?.success) setBuiltins(builtinsRes.integrations || [])
      if (listRes?.success) setConnected(listRes.integrations || [])
      if (statsRes?.success) setStats(statsRes.stats)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const isConnected = (provider: string) => connected.some((c) => c.provider === provider)

  const handleConnect = async (provider: string, name: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('integrations:save', {
        provider,
        name,
        config: { webhookUrl }
      })
      if (res?.success) {
        toast.success(`${name} connected`)
        setConnectingProvider(null)
        setWebhookUrl('')
        await load()
      } else {
        toast.error(res?.error || 'Failed to connect')
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleTest = async (integrationId: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('integrations:test', { integrationId })
    if (res?.success) toast.success('Connection healthy')
    else toast.error(res?.error || 'Test failed')
  }

  const handleDelete = async (integrationId: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('integrations:delete', {
      integrationId
    })
    if (res?.success) await load()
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
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary flex items-center">
          <PuzzlePieceIcon className="h-5 w-5 mr-2" /> Integration Marketplace
        </h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          {stats
            ? `${connected.length} connected, ${stats.totalSyncs ?? 0} syncs run`
            : `${connected.length} connected`}
        </p>
      </div>

      {connected.length > 0 && (
        <div className="px-6 py-4 border-b border-arix-border">
          <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide mb-2">
            Connected
          </p>
          <div className="space-y-2">
            {connected.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div className="flex items-center">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500" />
                  <span className="text-sm font-medium text-arix-text-primary">{c.name}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleTest(c.id)}
                    className="text-xs px-2 py-1 rounded bg-arix-bg border border-arix-border text-arix-text-secondary hover:text-arix-text-primary"
                  >
                    Test
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6">
        <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide mb-3">
          Available
        </p>
        <div className="grid grid-cols-2 gap-3">
          {builtins.map((b) => (
            <div
              key={b.provider}
              className="rounded-lg border border-arix-border bg-arix-surface p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <BoltIcon className="h-5 w-5 mr-2 text-arix-accent" />
                  <span className="text-sm font-semibold text-arix-text-primary">{b.name}</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-arix-bg text-arix-text-secondary">
                  {b.category}
                </span>
              </div>
              <p className="text-xs text-arix-text-secondary mt-2">{b.description}</p>

              {connectingProvider === b.provider ? (
                <div className="mt-3 space-y-2">
                  <input
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder={b.authFields?.[0]?.placeholder || 'Credentials'}
                    className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setConnectingProvider(null)}
                      className="text-xs px-2 py-1 rounded border border-arix-border text-arix-text-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleConnect(b.provider, b.name)}
                      className="text-xs px-2 py-1 rounded bg-arix-accent text-arix-on-accent"
                    >
                      Connect
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setConnectingProvider(b.provider)}
                  disabled={isConnected(b.provider)}
                  className="mt-3 text-xs px-3 py-1.5 rounded-md border border-arix-border text-arix-text-primary bg-arix-bg disabled:opacity-40"
                >
                  {isConnected(b.provider) ? 'Connected' : 'Connect'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
