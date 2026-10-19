import React, { useState, useEffect } from 'react'
import {
  Plug,
  Settings,
  Play,
  Pause,
  Trash2,
  RefreshCw,
  Plus,
  ExternalLink,
  FileText,
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { SvgIllustration } from '../../components/shared/SvgIllustration'

interface PluginManifest {
  id: string
  name: string
  version: string
  description: string
  author?: string
  main: string
  ui?: string
  icon?: string
  permissions?: string[]
  commands?: Array<{ id: string; name: string; description?: string; category?: string }>
  events?: string[]
}

interface LoadedPlugin {
  id: string
  manifest: PluginManifest
  active: boolean
  error?: string
  lastUpdated: number
}

interface PluginManagerProps {
  onInstall?: () => void
}

export const PluginManager: React.FC<PluginManagerProps> = ({ onInstall }) => {
  const [plugins, setPlugins] = useState<LoadedPlugin[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPlugin, setSelectedPlugin] = useState<LoadedPlugin | null>(null)
  const [showInstallDialog, setShowInstallDialog] = useState(false)
  const [installPath, setInstallPath] = useState('')

  const fetchPlugins = async () => {
    setIsLoading(true)
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('plugins:list')
      setPlugins(result || [])
    } catch (e: any) {
      console.error('Failed to fetch plugins:', e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchPlugins()
    const interval = setInterval(fetchPlugins, 5000)
    return () => clearInterval(interval)
  }, [])

  const togglePlugin = async (plugin: LoadedPlugin) => {
    try {
      if (plugin.active) {
        await (window as any).electron?.ipcRenderer.invoke('plugins:unload', { id: plugin.id })
      } else {
        await (window as any).electron?.ipcRenderer.invoke('plugins:load', { id: plugin.id })
      }
      fetchPlugins()
    } catch (e: any) {
      console.error('Failed to toggle plugin:', e)
    }
  }

  const reloadPlugin = async (plugin: LoadedPlugin) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('plugins:reload', { id: plugin.id })
      fetchPlugins()
    } catch (e: any) {
      console.error('Failed to reload plugin:', e)
    }
  }

  const deletePlugin = async (plugin: LoadedPlugin) => {
    if (!confirm(`Delete plugin "${plugin.manifest.name}"? This cannot be undone.`)) return
    try {
      await (window as any).electron?.ipcRenderer.invoke('plugins:delete', { id: plugin.id })
      fetchPlugins()
    } catch (e: any) {
      console.error('Failed to delete plugin:', e)
    }
  }

  const handleInstall = async () => {
    if (!installPath) return
    try {
      await (window as any).electron?.ipcRenderer.invoke('plugins:install', { path: installPath })
      setShowInstallDialog(false)
      setInstallPath('')
      fetchPlugins()
    } catch (e: any) {
      console.error('Failed to install plugin:', e)
    }
  }

  const getStatusIcon = (plugin: LoadedPlugin) => {
    if (plugin.error) return <XCircle size={10} color="var(--arix-danger)" />
    return plugin.active ? (
      <CheckCircle size={10} color="var(--arix-success)" />
    ) : (
      <Pause size={10} color="var(--arix-text-secondary)" />
    )
  }

  return (
    <div
      style={{
        padding: 16,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
          flexShrink: 0
        }}
      >
        <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
          <Plug size={13} style={{ marginRight: 6 }} /> Plugin Manager
        </h3>
        <button
          onClick={() => setShowInstallDialog(true)}
          style={{
            padding: '4px 8px',
            background: 'var(--arix-accent)',
            border: 'none',
            borderRadius: 6,
            color: 'var(--arix-on-accent)',
            fontSize: 10,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Plus size={10} /> Install
        </button>
      </div>

      {plugins.length === 0 ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            textAlign: 'center',
            color: 'var(--arix-text-secondary)'
          }}
        >
          <SvgIllustration type="empty" size={48} />
          <p style={{ fontSize: 11 }}>No plugins installed</p>
          <p style={{ fontSize: 10, opacity: 0.6, maxWidth: 240, textAlign: 'center' }}>
            Install plugins to extend Arix functionality. Plugins can add new tools, automate
            workflows, and integrate with external services.
          </p>
          <button
            onClick={() => setShowInstallDialog(true)}
            style={{
              marginTop: 8,
              padding: '6px 14px',
              background: 'var(--arix-accent)',
              border: 'none',
              borderRadius: 6,
              color: 'var(--arix-on-accent)',
              fontSize: 11,
              cursor: 'pointer'
            }}
          >
            Install Plugin
          </button>
        </div>
      ) : (
        <div
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}
        >
          {plugins.map((plugin) => (
            <div
              key={plugin.id}
              style={{
                padding: 12,
                background: 'var(--arix-bg-surface)',
                border: plugin.active
                  ? '1px solid var(--arix-accent)'
                  : '1px solid var(--arix-border)',
                borderRadius: 8
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 4
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {plugin.manifest.icon ? (
                    <ExternalLink size={14} />
                  ) : (
                    <Plug
                      size={14}
                      color={plugin.active ? 'var(--arix-info)' : 'var(--arix-text-secondary)'}
                    />
                  )}
                  <span
                    style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                  >
                    {plugin.manifest.name}
                  </span>
                  <span
                    style={{
                      fontSize: 9,
                      color: 'var(--arix-text-secondary)',
                      padding: '1px 6px',
                      background: 'rgba(0,0,0,0.2)',
                      borderRadius: 3
                    }}
                  >
                    v{plugin.manifest.version}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    onClick={() => togglePlugin(plugin)}
                    title={plugin.active ? 'Deactivate' : 'Activate'}
                    style={{
                      padding: 3,
                      background: 'transparent',
                      border: '1px solid var(--arix-border)',
                      borderRadius: 3,
                      color: 'var(--arix-text-secondary)',
                      cursor: 'pointer',
                      fontSize: 9
                    }}
                  >
                    {plugin.active ? <Pause size={10} /> : <Play size={10} />}
                  </button>
                  <button
                    onClick={() => reloadPlugin(plugin)}
                    title="Reload"
                    style={{
                      padding: 3,
                      background: 'transparent',
                      border: '1px solid var(--arix-border)',
                      borderRadius: 3,
                      color: 'var(--arix-text-secondary)',
                      cursor: 'pointer',
                      fontSize: 9
                    }}
                  >
                    <RefreshCw size={10} />
                  </button>
                  <button
                    onClick={() => deletePlugin(plugin)}
                    title="Delete"
                    style={{
                      padding: 3,
                      background: 'transparent',
                      border: '1px solid var(--arix-danger)',
                      borderRadius: 3,
                      color: 'var(--arix-danger)',
                      cursor: 'pointer',
                      fontSize: 9
                    }}
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>

              <p style={{ margin: '4px 0', fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                {plugin.manifest.description}
              </p>

              {plugin.error && (
                <div
                  style={{
                    marginTop: 4,
                    padding: 4,
                    background: 'rgba(239,68,68,0.1)',
                    border: '1px solid rgba(239,68,68,0.3)',
                    borderRadius: 4,
                    fontSize: 9,
                    color: 'var(--arix-danger)'
                  }}
                >
                  Error: {plugin.error}
                </div>
              )}

              {plugin.manifest.permissions && plugin.manifest.permissions.length > 0 && (
                <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
                  {plugin.manifest.permissions.map((perm) => (
                    <span
                      key={perm}
                      style={{
                        fontSize: 8,
                        padding: '2px 6px',
                        background: 'rgba(59,130,238,0.15)',
                        borderRadius: 3,
                        color: 'var(--arix-info)'
                      }}
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              )}

              <div
                style={{
                  marginTop: 6,
                  padding: 4,
                  background: 'rgba(251,191,36,0.08)',
                  border: '1px solid rgba(251,191,36,0.2)',
                  borderRadius: 4,
                  fontSize: 8,
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <span style={{ fontWeight: 600, color: 'var(--arix-warning)' }}>
                  Trust Boundary:
                </span>{' '}
                {plugin.active
                  ? 'Active — has access to IPC, file system, and configured permissions'
                  : 'Inactive — no access to host resources'}
                {plugin.manifest.permissions && plugin.manifest.permissions.includes('fs') && (
                  <span style={{ color: 'var(--arix-warning)', marginLeft: 4 }}>⚠ File access</span>
                )}
                {plugin.manifest.permissions && plugin.manifest.permissions.includes('network') && (
                  <span style={{ color: 'var(--arix-warning)', marginLeft: 4 }}>
                    ⚠ Network access
                  </span>
                )}
              </div>

              {plugin.manifest.commands && plugin.manifest.commands.length > 0 && (
                <div style={{ marginTop: 6 }}>
                  <div
                    style={{ fontSize: 8, color: 'var(--arix-text-secondary)', marginBottom: 4 }}
                  >
                    Commands:
                  </div>
                  {plugin.manifest.commands.map((cmd) => (
                    <div
                      key={cmd.id}
                      style={{ fontSize: 9, color: 'var(--arix-text-secondary)', padding: '2px 0' }}
                    >
                      • {cmd.name}: {cmd.description || cmd.id}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showInstallDialog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000
          }}
        >
          <div
            style={{
              width: 360,
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20
            }}
          >
            <h4
              style={{
                margin: '0 0 12px 0',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--arix-text-primary)'
              }}
            >
              Install Plugin
            </h4>
            <p style={{ margin: '0 0 12px 0', fontSize: 10, color: 'var(--arix-text-secondary)' }}>
              Enter the path to the plugin folder or .zip file.
            </p>
            <input
              type="text"
              value={installPath}
              onChange={(e) => setInstallPath(e.target.value)}
              placeholder="C:/path/to/plugin or plugin.zip"
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-primary)',
                fontSize: 10,
                outline: 'none'
              }}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowInstallDialog(false)
                  setInstallPath('')
                }}
                style={{
                  padding: '6px 14px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-secondary)',
                  fontSize: 11,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleInstall}
                style={{
                  padding: '6px 14px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  borderRadius: 6,
                  color: 'var(--arix-on-accent)',
                  fontSize: 11,
                  cursor: 'pointer'
                }}
              >
                Install
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
