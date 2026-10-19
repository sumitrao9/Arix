import React, { useState, useEffect } from 'react'
import { Wifi, WifiOff, BarChart2, RefreshCw, Gauge, Check, X, Copy } from 'lucide-react'

interface ProxyHealthStats {
  host: string
  port: string
  avgLatency: number
  failureCount: number
  successCount: number
  lastChecked: number
  isHealthy: boolean
  history: Array<{ timestamp: number; latency: number; success: boolean }>
}

interface ProxyConfig {
  id?: string
  host: string
  port: string
  username?: string
  password?: string
  protocol?: 'http' | 'socks5'
  label?: string
}

interface ProxyHealthMonitorProps {
  profileId: string | null
}

export const ProxyHealthMonitor: React.FC<ProxyHealthMonitorProps> = ({ profileId }) => {
  const [proxies, setProxies] = useState<ProxyConfig[]>([])
  const [healthStats, setHealthStats] = useState<Map<string, ProxyHealthStats>>(new Map())
  const [isChecking, setIsChecking] = useState(false)
  const [isMonitoring, setIsMonitoring] = useState(false)

  const fetchProxies = async () => {
    try {
      // Handler returns a bare array (not { proxies }); tolerate both shapes.
      const result = await window.arix?.proxyGetProfiles()
      setProxies(Array.isArray(result) ? result : result?.proxies || [])
    } catch (e: any) {
      console.error('Failed to fetch proxies:', e)
    }
  }

  const checkAll = async () => {
    if (proxies.length === 0) return
    setIsChecking(true)
    try {
      const result = await window.arix?.proxyCheckHealth()
      if (result && Array.isArray(result)) {
        const newMap = new Map<string, ProxyHealthStats>()
        for (const stat of result) {
          newMap.set(`${stat.host}:${stat.port}`, stat)
        }
        setHealthStats(newMap)
      }
    } catch (e: any) {
      console.error('Failed to check proxy health:', e)
    } finally {
      setIsChecking(false)
    }
  }

  const toggleMonitoring = async () => {
    try {
      // proxy:monitor is a read-only stats endpoint in main; the toggle is a
      // client-side affordance only. Keep the typed call for parity.
      await window.arix?.proxyMonitor()
      setIsMonitoring(!isMonitoring)
    } catch (e: any) {
      console.error('Failed to toggle monitoring:', e)
    }
  }

  useEffect(() => {
    fetchProxies()
    if (proxies.length > 0) {
      checkAll()
    }
  }, [profileId])

  const renderProxyCard = (proxy: ProxyConfig) => {
    const key = `${proxy.host}:${proxy.port}`
    const stats = healthStats.get(key)
    const latency = stats ? stats.avgLatency : null
    const isHealthy = stats ? stats.isHealthy : null

    return (
      <div
        key={key}
        style={{
          padding: 12,
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#fff' }}>
              {proxy.label || proxy.host}
            </span>
            {isHealthy === true && <Check size={10} color="var(--arix-success)" />}
            {isHealthy === false && <X size={10} color="var(--arix-danger)" />}
            {isHealthy === null && <RefreshCw size={10} color="var(--arix-text-secondary)" />}
          </div>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
            {proxy.protocol || 'http'}://{proxy.host}:{proxy.port}
          </div>
        </div>

        {latency !== null && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              backgroundColor: 'rgba(59,130,238,0.1)',
              padding: '4px 8px',
              borderRadius: 6
            }}
          >
            <Gauge size={10} color="var(--arix-info)" />
            <span style={{ fontSize: 11, color: 'var(--arix-info)' }}>{Math.round(latency)}ms</span>
          </div>
        )}

        {stats && (
          <div
            style={{ display: 'flex', gap: 8, fontSize: 10, color: 'var(--arix-text-secondary)' }}
          >
            <span style={{ color: 'var(--arix-success)' }}>✓{stats.successCount}</span>
            <span style={{ color: 'var(--arix-danger)' }}>✗{stats.failureCount}</span>
          </div>
        )}

        <button
          onClick={() =>
            navigator.clipboard.writeText(
              `${proxy.protocol || 'http'}://${proxy.host}:${proxy.port}`
            )
          }
          title="Copy proxy URL"
          style={{
            padding: 4,
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer'
          }}
        >
          <Copy size={10} />
        </button>
      </div>
    )
  }

  if (proxies.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          color: 'var(--arix-text-secondary)',
          fontSize: 11,
          textAlign: 'center'
        }}
      >
        <WifiOff size={32} style={{ opacity: 0.2, marginBottom: 8 }} />
        <p>No proxies configured for this profile.</p>
        <p style={{ fontSize: 10, opacity: 0.6 }}>
          Add proxies in Settings to enable health monitoring.
        </p>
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
          <Wifi size={13} style={{ marginRight: 6 }} /> Proxy Health Monitor
        </h3>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={checkAll}
            disabled={isChecking}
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
              gap: 4,
              opacity: isChecking ? 0.5 : 1
            }}
          >
            <RefreshCw size={10} />
          </button>
          <button
            onClick={toggleMonitoring}
            style={{
              padding: '4px 8px',
              background: isMonitoring ? 'rgba(34,197,94,0.15)' : 'transparent',
              border: `1px solid ${isMonitoring ? 'var(--arix-success)' : 'var(--arix-border)'}`,
              borderRadius: 4,
              color: isMonitoring ? 'var(--arix-success)' : 'var(--arix-text-secondary)',
              fontSize: 10,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            {isMonitoring ? '● Monitoring' : '○ Start'}
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {proxies.map(renderProxyCard)}
      </div>

      {proxies.length > 0 && (
        <div
          style={{ marginTop: 8, fontSize: 10, color: 'var(--arix-text-secondary)', flexShrink: 0 }}
        >
          {proxies.length} proxy{proxies.length > 1 ? 'ies' : 'y'} configured
        </div>
      )}
    </div>
  )
}
