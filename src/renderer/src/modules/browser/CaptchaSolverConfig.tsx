import React, { useState, useEffect } from 'react'
import { Shield, Key, Check, Save, RefreshCw, Globe } from 'lucide-react'

interface CaptchaConfig {
  provider: '2captcha' | 'anti-captcha'
  apiKey: string
  enabled: boolean
}

interface CaptchaSolverConfigProps {
  profileId: string | null
}

export const CaptchaSolverConfig: React.FC<CaptchaSolverConfigProps> = ({ profileId }) => {
  const [config, setConfig] = useState<CaptchaConfig>({
    provider: '2captcha',
    apiKey: '',
    enabled: false
  })
  const [balance, setBalance] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const loadConfig = async () => {
    try {
      const result = await window.arix?.captchaGetConfig()
      if (result) {
        setConfig(result)
      }
    } catch (e: any) {
      console.error('Failed to load captcha config:', e)
    }
  }

  useEffect(() => {
    loadConfig()
  }, [profileId])

  const saveConfig = async () => {
    setIsLoading(true)
    try {
      // Handler signature is { provider, apiKey }; the old raw call sent the
      // whole config object under the wrong key, silently storing nothing.
      await window.arix?.captchaSaveConfig(config.provider, config.apiKey)
    } catch (e: any) {
      console.error('Failed to save captcha config:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const checkBalance = async () => {
    setIsLoading(true)
    try {
      const result = await window.arix?.captchaGetBalance(config.provider, config.apiKey)
      setBalance(result?.balance)
    } catch (e: any) {
      console.error('Failed to check balance:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const isConfigured = config.apiKey.length >= 10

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
          <Shield size={13} style={{ marginRight: 6 }} /> CAPTCHA Auto-Solver
        </h3>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          Configure an external CAPTCHA solving service to automatically solve reCAPTCHA, hCaptcha,
          and image CAPTCHAs.
        </div>
      </div>

      <div
        style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, overflowY: 'auto' }}
      >
        {!isConfigured && (
          <div
            style={{
              padding: 12,
              background: 'rgba(59,130,238,0.1)',
              border: '1px solid rgba(59,130,238,0.3)',
              borderRadius: 8,
              fontSize: 11,
              color: 'var(--arix-text-secondary)'
            }}
          >
            <Globe size={12} style={{ marginRight: 4 }} />
            You need an API key from 2captcha.com or anti-captcha.com to use this feature.
          </div>
        )}

        <div style={{ display: 'flex', gap: 12 }}>
          <div>
            <label
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                display: 'block',
                marginBottom: 4
              }}
            >
              Provider
            </label>
            <select
              value={config.provider}
              onChange={(e) => setConfig({ ...config, provider: e.target.value as any })}
              style={{
                padding: '6px 8px',
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: '#fff',
                fontSize: 11,
                outline: 'none',
                minWidth: 120
              }}
            >
              <option value="2captcha">2Captcha</option>
              <option value="anti-captcha">Anti-Captcha</option>
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <label
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                display: 'block',
                marginBottom: 4
              }}
            >
              API Key
            </label>
            <div style={{ position: 'relative' }}>
              <Key
                size={10}
                style={{
                  position: 'absolute',
                  left: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--arix-text-secondary)'
                }}
              />
              <input
                type="password"
                value={config.apiKey}
                onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                style={{
                  width: '100%',
                  padding: '6px 8px 6px 26px',
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 4,
                  color: '#fff',
                  fontSize: 11,
                  outline: 'none'
                }}
                placeholder="Enter your API key..."
              />
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 10,
            color: 'var(--arix-text-secondary)'
          }}
        >
          <input
            type="checkbox"
            id="captcha-enabled"
            checked={config.enabled}
            onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
            style={{ accentColor: 'var(--arix-accent)' }}
          />
          <label htmlFor="captcha-enabled" style={{ cursor: 'pointer' }}>
            Enable automatic CAPTCHA solving
          </label>
        </div>

        {isConfigured && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              onClick={checkBalance}
              disabled={isLoading}
              style={{
                padding: '4px 10px',
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: '#fff',
                fontSize: 10,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <RefreshCw size={10} /> Check Balance
            </button>
            {balance !== null && (
              <span
                style={{
                  fontSize: 11,
                  color: balance > 0 ? 'var(--arix-success)' : 'var(--arix-danger)'
                }}
              >
                Balance: ${balance.toFixed(2)}
              </span>
            )}
          </div>
        )}

        <div
          style={{
            padding: 10,
            background: 'rgba(0,0,0,0.2)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            fontSize: 10,
            color: 'var(--arix-text-secondary)'
          }}
        >
          <Check size={10} style={{ marginRight: 4 }} /> When a CAPTCHA is detected, it will be
          automatically solved using the configured provider.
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
          color: '#fff',
          fontSize: 11,
          fontWeight: 600,
          cursor: 'pointer',
          flexShrink: 0,
          opacity: isLoading ? 0.7 : 1
        }}
      >
        Save Configuration
      </button>
    </div>
  )
}
