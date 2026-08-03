import React, { useState, useEffect, useRef } from 'react'
import {
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  Settings,
  Save,
  RefreshCw,
  Plus,
  Trash2,
  Power,
  PowerOff,
  AlertCircle
} from 'lucide-react'

interface HeadlessProfile {
  id: string
  name: string
  width?: number
  height?: number
  deviceType: 'desktop' | 'mobile' | 'tablet'
  userAgent?: string
  locale?: string
  language?: string
}

interface HeadlessSettingsProps {
  profileId: string
}

const DEVICE_PRESETS = [
  {
    type: 'desktop' as const,
    name: 'Desktop',
    icon: <Monitor size={12} />,
    width: 1920,
    height: 1080,
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  },
  {
    type: 'mobile' as const,
    name: 'Mobile',
    icon: <Smartphone size={12} />,
    width: 375,
    height: 667,
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  },
  {
    type: 'tablet' as const,
    name: 'Tablet',
    icon: <Tablet size={12} />,
    width: 768,
    height: 1024,
    ua: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  }
]

export const HeadlessSettings: React.FC<HeadlessSettingsProps> = ({ profileId }) => {
  const [profiles, setProfiles] = useState<HeadlessProfile[]>([])
  const [selectedProfile, setSelectedProfile] = useState<HeadlessProfile | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [activeTabs, setActiveTabs] = useState<string[]>([])

  const loadProfiles = async () => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('headless:get-profiles', {
        profileId
      })
      setProfiles(result || [])
    } catch (e: any) {
      console.error('Failed to load profiles:', e)
    }
  }

  const loadActiveTabs = async () => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('headless:get-tabs', {
        profileId
      })
      setActiveTabs(result || [])
    } catch (e: any) {
      console.error('Failed to load tabs:', e)
    }
  }

  useEffect(() => {
    loadProfiles()
    loadActiveTabs()
  }, [profileId])

  const createProfile = (preset: (typeof DEVICE_PRESETS)[0]) => {
    const profile: HeadlessProfile = {
      id: `hprof-${Date.now()}`,
      name: `${preset.name} ${profiles.length + 1}`,
      width: preset.width,
      height: preset.height,
      deviceType: preset.type,
      userAgent: preset.ua
    }
    setSelectedProfile(profile)
  }

  const saveProfile = async () => {
    if (!selectedProfile) return
    setIsLoading(true)
    try {
      await (window as any).electron?.ipcRenderer.invoke('headless:save-profile', {
        profileId,
        profile: selectedProfile
      })
      await loadProfiles()
      setSelectedProfile(null)
    } catch (e: any) {
      console.error('Failed to save profile:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const launchHeadless = async (profile: HeadlessProfile, url: string) => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('headless:create-tab', {
        profileId: profile.id,
        url
      })
      await loadActiveTabs()
    } catch (e: any) {
      console.error('Failed to launch headless tab:', e)
    }
  }

  const closeTab = async (tabId: string) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('headless:close-tab', { tabId })
      await loadActiveTabs()
    } catch (e: any) {
      console.error('Failed to close tab:', e)
    }
  }

  const captureScreenshot = async (tabId: string) => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('headless:screenshot', {
        tabId
      })
      if (result.path) {
        const link = document.createElement('a')
        link.href = `file://${result.path}`
        link.download = result.filename
        link.click()
      }
    } catch (e: any) {
      console.error('Failed to capture screenshot:', e)
    }
  }

  const runScrape = async (tabId: string, url: string) => {
    try {
      const result = await (window as any).electron?.ipcRenderer.invoke('headless:scrape', {
        tabId,
        url
      })
      const event = new CustomEvent('arix-headless-results', { detail: result })
      window.dispatchEvent(event)
    } catch (e: any) {
      console.error('Failed to scrape:', e)
    }
  }

  if (selectedProfile) {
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
        <h3 style={{ margin: '0 0 12px 0', fontSize: 13, fontWeight: 600 }}>
          Edit Headless Profile
        </h3>
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflowY: 'auto' }}
        >
          <div>
            <label
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                display: 'block',
                marginBottom: 4
              }}
            >
              Name
            </label>
            <input
              type="text"
              value={selectedProfile.name}
              onChange={(e) => setSelectedProfile({ ...selectedProfile, name: e.target.value })}
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: '#fff',
                fontSize: 11,
                outline: 'none'
              }}
            />
          </div>
          <div>
            <label
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                display: 'block',
                marginBottom: 4
              }}
            >
              Dimensions
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="number"
                value={selectedProfile.width || 0}
                onChange={(e) =>
                  setSelectedProfile({ ...selectedProfile, width: parseInt(e.target.value) || 0 })
                }
                style={{
                  flex: 1,
                  padding: 6,
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 4,
                  color: '#fff',
                  fontSize: 11,
                  outline: 'none'
                }}
              />
              <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)', margin: 'auto' }}>
                ×
              </span>
              <input
                type="number"
                value={selectedProfile.height || 0}
                onChange={(e) =>
                  setSelectedProfile({ ...selectedProfile, height: parseInt(e.target.value) || 0 })
                }
                style={{
                  flex: 1,
                  padding: 6,
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 4,
                  color: '#fff',
                  fontSize: 11,
                  outline: 'none'
                }}
              />
            </div>
          </div>
          <div>
            <label
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                display: 'block',
                marginBottom: 4
              }}
            >
              User Agent
            </label>
            <input
              type="text"
              value={selectedProfile.userAgent || ''}
              onChange={(e) =>
                setSelectedProfile({ ...selectedProfile, userAgent: e.target.value })
              }
              style={{
                width: '100%',
                padding: 6,
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: '#fff',
                fontSize: 10,
                outline: 'none'
              }}
              placeholder="Custom or leave blank for default"
            />
          </div>
          <input
            type="text"
            value={selectedProfile.locale || ''}
            onChange={(e) => setSelectedProfile({ ...selectedProfile, locale: e.target.value })}
            style={{
              width: '100%',
              padding: 6,
              background: 'rgba(0,0,0,0.3)',
              border: '1px solid var(--arix-border)',
              borderRadius: 4,
              color: '#fff',
              fontSize: 11,
              outline: 'none'
            }}
            placeholder="Locale (e.g., en-US)"
          />
          <input
            type="text"
            value={selectedProfile.language || ''}
            onChange={(e) => setSelectedProfile({ ...selectedProfile, language: e.target.value })}
            style={{
              width: '100%',
              padding: 6,
              background: 'rgba(0,0,0,0.3)',
              border: '1px solid var(--arix-border)',
              borderRadius: 4,
              color: '#fff',
              fontSize: 11,
              outline: 'none'
            }}
            placeholder="Language (e.g., en-US,en)"
          />
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button
            onClick={() => setSelectedProfile(null)}
            style={{
              flex: 1,
              padding: '8px',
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
            onClick={saveProfile}
            disabled={isLoading}
            style={{
              flex: 1,
              padding: '8px',
              background: 'var(--arix-accent)',
              border: 'none',
              borderRadius: 6,
              color: '#fff',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              opacity: isLoading ? 0.7 : 1
            }}
          >
            Save
          </button>
        </div>
      </div>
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
      <div style={{ marginBottom: 12, flexShrink: 0 }}>
        <h3 style={{ margin: '0 0 4px 0', fontSize: 13, fontWeight: 600 }}>
          <Monitor size={13} style={{ marginRight: 6 }} /> Headless Browser Profiles
        </h3>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          Create headless browser profiles for automated scraping and testing.
        </div>
      </div>

      <div style={{ marginBottom: 12, flexShrink: 0 }}>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 6 }}>
          Quick Presets
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {DEVICE_PRESETS.map((preset) => (
            <button
              key={preset.type}
              onClick={() => createProfile(preset)}
              style={{
                padding: '8px 12px',
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: '#fff',
                fontSize: 10,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                minWidth: 80
              }}
            >
              {preset.icon} {preset.name}
            </button>
          ))}
        </div>
      </div>

      {activeTabs.length > 0 && (
        <div style={{ marginBottom: 12, flexShrink: 0 }}>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 6 }}>
            Active Headless Tabs
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {activeTabs.map((tabId) => (
              <div
                key={tabId}
                style={{
                  display: 'flex',
                  gap: 6,
                  alignItems: 'center',
                  padding: 8,
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6
                }}
              >
                <span style={{ fontSize: 10, color: '#fff', flex: 1 }}>{tabId}</span>
                <button
                  onClick={() => captureScreenshot(tabId)}
                  style={{
                    padding: 4,
                    background: 'transparent',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 9
                  }}
                >
                  Screenshot
                </button>
                <button
                  onClick={() => closeTab(tabId)}
                  style={{
                    padding: 4,
                    background: 'transparent',
                    border: '1px solid #ef4444',
                    borderRadius: 4,
                    color: '#ef4444',
                    cursor: 'pointer',
                    fontSize: 9
                  }}
                >
                  <PowerOff size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {profiles.length > 0 && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 6 }}>
            Saved Profiles
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {profiles.map((p) => (
              <div
                key={p.id}
                style={{
                  padding: 10,
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 6
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#fff' }}>{p.name}</span>
                  <button
                    onClick={() => setSelectedProfile(p)}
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
                </div>
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 6 }}>
                  {p.deviceType} · {p.width}×{p.height}
                </div>
                <input
                  type="text"
                  placeholder="Enter URL to navigate..."
                  style={{
                    width: '100%',
                    padding: 4,
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 4,
                    color: '#fff',
                    fontSize: 10,
                    outline: 'none'
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.currentTarget.value) {
                      launchHeadless(p, e.currentTarget.value)
                      e.currentTarget.value = ''
                    }
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {profiles.length === 0 && activeTabs.length === 0 && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            color: 'var(--arix-text-secondary)',
            textAlign: 'center'
          }}
        >
          <AlertCircle size={32} style={{ opacity: 0.2 }} />
          <p style={{ fontSize: 11 }}>No headless profiles yet.</p>
          <p style={{ fontSize: 10, opacity: 0.6 }}>
            Create a profile using the presets above to get started.
          </p>
        </div>
      )}
    </div>
  )
}
