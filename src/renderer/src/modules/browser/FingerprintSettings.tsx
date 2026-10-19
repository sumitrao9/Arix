import React, { useState, useEffect } from 'react'
import {
  MousePointerClick,
  Smartphone,
  Monitor,
  Globe,
  Eye,
  EyeOff,
  Settings,
  Save,
  RefreshCw,
  Copy,
  Info,
  ToggleLeft,
  ToggleRight,
  User
} from 'lucide-react'

interface FingerprintConfig {
  enabled: boolean
  userAgent?: string
  platform?: string
  languages?: string[]
  canvas?: boolean
  webgl?: boolean
  audio?: boolean
  webrtc?: boolean
  screen?: { width: number; height: number; colorDepth: number }
}

interface FingerprintSettingsProps {
  profileId: string
}

export const FingerprintSettings: React.FC<FingerprintSettingsProps> = ({ profileId }) => {
  const [config, setConfig] = useState<FingerprintConfig>({
    enabled: false,
    userAgent: '',
    platform: '',
    languages: ['en-US', 'en'],
    canvas: true,
    webgl: true,
    audio: true,
    webrtc: true,
    screen: { width: 1920, height: 1080, colorDepth: 24 }
  })
  const [isLoading, setIsLoading] = useState(false)

  const loadConfig = async () => {
    try {
      const result = await window.arix?.fingerprintGet(profileId)
      if (result) setConfig(result)
    } catch (e: any) {
      console.error('Failed to load fingerprint config:', e)
    }
  }

  useEffect(() => {
    loadConfig()
  }, [profileId])

  const saveConfig = async () => {
    setIsLoading(true)
    try {
      await window.arix?.fingerprintSave(profileId, config)
    } catch (e: any) {
      console.error('Failed to save fingerprint config:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const randomize = () => {
    const fps = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ]
    const randomUA = fps[Math.floor(Math.random() * fps.length)]
    const randomScreen = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1536, height: 864 },
      { width: 2560, height: 1440 }
    ][Math.floor(Math.random() * 4)]

    setConfig({
      ...config,
      enabled: true,
      userAgent: randomUA,
      screen: { ...config.screen, ...randomScreen, colorDepth: config.screen?.colorDepth || 24 }
    })
  }

  const toggleSetting = (key: keyof FingerprintConfig) => {
    setConfig({ ...config, [key]: !config[key] })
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
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4
          }}
        >
          <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
            <User size={13} style={{ marginRight: 6 }} /> Browser Fingerprint Masking
          </h3>
          <button
            onClick={randomize}
            style={{
              padding: '4px 8px',
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              borderRadius: 4,
              color: 'var(--arix-text-secondary)',
              fontSize: 10,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
            title="Generate random fingerprint values"
          >
            <RefreshCw size={10} /> Randomize
          </button>
        </div>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          Mask browser fingerprint attributes to prevent tracking and detection during automated
          browsing.
        </div>
      </div>

      <div
        style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflowY: 'auto' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: 8,
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            background: 'rgba(0,0,0,0.2)'
          }}
        >
          <ToggleLeft size={16} color="var(--arix-text-secondary)" />
          <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)', flex: 1 }}>
            Enable fingerprint masking
          </span>
          <button
            onClick={() => setConfig({ ...config, enabled: !config.enabled })}
            style={{
              width: 36,
              height: 20,
              borderRadius: 10,
              background: config.enabled ? 'var(--arix-accent)' : 'var(--arix-border)',
              border: 'none',
              cursor: 'pointer',
              position: 'relative'
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: 16,
                height: 16,
                borderRadius: '50%',
                background: 'var(--arix-on-accent)',
                top: 2,
                left: config.enabled ? 18 : 2,
                transition: 'all 0.2s'
              }}
            />
          </button>
        </div>

        {config.enabled && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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
                  value={config.userAgent || ''}
                  onChange={(e) => setConfig({ ...config, userAgent: e.target.value })}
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
                  placeholder="Custom User-Agent string"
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
                  Platform
                </label>
                <select
                  value={config.platform || ''}
                  onChange={(e) => setConfig({ ...config, platform: e.target.value })}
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
                >
                  <option value="">Auto</option>
                  <option value="Win32">Windows (Win32)</option>
                  <option value="MacIntel">macOS (MacIntel)</option>
                  <option value="Linux x86_64">Linux</option>
                </select>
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
                  Languages
                </label>
                <input
                  type="text"
                  value={config.languages?.join(', ') || ''}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      languages: e.target.value
                        ? e.target.value.split(',').map((s) => s.trim())
                        : []
                    })
                  }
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
                  placeholder="en-US, en, es"
                />
              </div>

              <div>
                <label
                  style={{
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)',
                    display: 'block',
                    marginBottom: 6
                  }}
                >
                  Screen Resolution
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="number"
                    value={config.screen?.width || 0}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        screen: { ...config.screen!, width: parseInt(e.target.value) || 0 }
                      })
                    }
                    style={{
                      flex: 1,
                      padding: 6,
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--arix-border)',
                      borderRadius: 4,
                      color: 'var(--arix-text-primary)',
                      fontSize: 10,
                      outline: 'none'
                    }}
                  />
                  <span
                    style={{ fontSize: 10, color: 'var(--arix-text-secondary)', margin: 'auto' }}
                  >
                    ×
                  </span>
                  <input
                    type="number"
                    value={config.screen?.height || 0}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        screen: { ...config.screen!, height: parseInt(e.target.value) || 0 }
                      })
                    }
                    style={{
                      flex: 1,
                      padding: 6,
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--arix-border)',
                      borderRadius: 4,
                      color: 'var(--arix-text-primary)',
                      fontSize: 10,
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
                    marginBottom: 6
                  }}
                >
                  Spoofing Options
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <ToggleRow
                    label="Canvas Fingerprinting"
                    enabled={config.canvas || false}
                    onChange={() => setConfig({ ...config, canvas: !config.canvas })}
                    icon={<MousePointerClick size={12} />}
                  />
                  <ToggleRow
                    label="WebGL Rendering"
                    enabled={config.webgl || false}
                    onChange={() => setConfig({ ...config, webgl: !config.webgl })}
                    icon={<Globe size={12} />}
                  />
                  <ToggleRow
                    label="AudioContext"
                    enabled={config.audio || false}
                    onChange={() => setConfig({ ...config, audio: !config.audio })}
                    icon={<RefreshCw size={12} />}
                  />
                  <ToggleRow
                    label="WebRTC IP Leak"
                    enabled={config.webrtc || false}
                    onChange={() => setConfig({ ...config, webrtc: !config.webrtc })}
                    icon={<Eye size={12} />}
                  />
                </div>
              </div>
            </div>
          </>
        )}

        <div
          style={{
            marginTop: 'auto',
            padding: 10,
            background: 'rgba(59,130,238,0.1)',
            border: '1px solid rgba(59,130,238,0.3)',
            borderRadius: 8,
            fontSize: 10,
            color: 'var(--arix-text-secondary)'
          }}
        >
          <Info size={10} style={{ marginRight: 4 }} />
          Fingerprint masking applies to all browser sessions in this profile. Existing sessions may
          need to be restarted.
        </div>
      </div>

      <button
        onClick={saveConfig}
        disabled={isLoading}
        style={{
          marginTop: 12,
          padding: '8px 16px',
          background: 'var(--arix-accent)',
          border: 'none',
          borderRadius: 6,
          color: 'var(--arix-on-accent)',
          fontSize: 11,
          fontWeight: 600,
          cursor: 'pointer',
          flexShrink: 0,
          opacity: isLoading ? 0.7 : 1
        }}
      >
        Save Fingerprint Settings
      </button>

      <FingerprintPreview config={config} />
    </div>
  )
}

const ToggleRow: React.FC<{
  label: string
  enabled: boolean
  onChange: () => void
  icon: React.ReactNode
}> = ({ label, enabled, onChange, icon }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: 6,
      background: 'rgba(255,255,255,0.03)',
      borderRadius: 4
    }}
  >
    {icon}
    <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)', flex: 1 }}>{label}</span>
    <button
      onClick={onChange}
      style={{
        width: 28,
        height: 16,
        borderRadius: 8,
        border: 'none',
        cursor: 'pointer',
        background: enabled ? 'var(--arix-accent)' : 'var(--arix-border)',
        position: 'relative'
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: 'var(--arix-on-accent)',
          top: 2,
          left: enabled ? 14 : 2,
          transition: 'all 0.2s'
        }}
      />
    </button>
  </div>
)

const FingerprintPreview: React.FC<{ config: FingerprintConfig }> = ({ config }) => (
  <div
    style={{
      marginTop: 12,
      padding: 10,
      background: 'rgba(0,0,0,0.2)',
      border: '1px solid var(--arix-border)',
      borderRadius: 8,
      flexShrink: 0
    }}
  >
    <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 6 }}>
      Current fingerprint preview
    </div>
    <div
      style={{
        fontSize: 9,
        color: 'var(--arix-text-secondary)',
        fontFamily: 'monospace',
        wordBreak: 'break-all'
      }}
    >
      UA: {config.userAgent || 'Auto'}
      <br />
      Platform: {config.platform || 'Auto'}
      <br />
      Screen: {config.screen?.width}×{config.screen?.height}×{config.screen?.colorDepth}
    </div>
  </div>
)
