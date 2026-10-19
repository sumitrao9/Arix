import React from 'react'

export const PluginHealthMonitor: React.FC = () => {
  const plugins = [
    { name: 'Email Engine', status: 'healthy', uptime: '2h 14m' },
    { name: 'Scraper', status: 'healthy', uptime: '1h 45m' },
    { name: 'Automation', status: 'warning', uptime: '45m' },
    { name: 'CRM Sync', status: 'healthy', uptime: '3h 02m' }
  ]
  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        Plugin Health
      </div>
      {plugins.map((p) => (
        <div
          key={p.name}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 0',
            borderBottom: '1px solid rgba(255,255,255,0.04)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: p.status === 'healthy' ? 'var(--arix-success)' : 'var(--arix-warning)'
              }}
            />
            <span style={{ fontSize: 12, color: 'var(--arix-text-primary)' }}>{p.name}</span>
          </div>
          <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>{p.uptime}</span>
        </div>
      ))}
    </div>
  )
}

export const ServiceMonitor: React.FC = () => {
  const services = [
    { name: 'MailEngine', status: 'running', cpu: '2.1%', mem: '48MB' },
    { name: 'IMAP Daemon', status: 'running', cpu: '0.8%', mem: '24MB' },
    { name: 'Webhook Server', status: 'running', cpu: '0.5%', mem: '16MB' },
    { name: 'Crawler', status: 'idle', cpu: '0%', mem: '12MB' }
  ]
  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        Services
      </div>
      {services.map((s) => (
        <div
          key={s.name}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 0',
            borderBottom: '1px solid rgba(255,255,255,0.04)'
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--arix-text-primary)' }}>{s.name}</span>
          <div
            style={{ display: 'flex', gap: 12, fontSize: 10, color: 'var(--arix-text-secondary)' }}
          >
            <span>{s.status}</span>
            <span>CPU: {s.cpu}</span>
            <span>MEM: {s.mem}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export const ErrorDashboard: React.FC = () => {
  const errors = [
    { time: '2m ago', message: 'SMTP connection timeout', severity: 'warning' },
    { time: '15m ago', message: 'Rate limit exceeded for proxy', severity: 'error' },
    { time: '1h ago', message: 'Failed to parse email template', severity: 'error' }
  ]
  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        Errors
      </div>
      {errors.map((e, i) => (
        <div
          key={i}
          style={{
            padding: '8px 0',
            borderBottom: '1px solid rgba(255,255,255,0.04)',
            display: 'flex',
            gap: 8,
            alignItems: 'flex-start'
          }}
        >
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: e.severity === 'error' ? 'var(--arix-danger)' : 'var(--arix-warning)',
              marginTop: 5,
              flexShrink: 0
            }}
          />
          <div>
            <div style={{ fontSize: 12, color: 'var(--arix-text-primary)' }}>{e.message}</div>
            <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>{e.time}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

export const DependencyViewer: React.FC = () => {
  const deps = [
    { name: 'react', version: '18.2.0', status: 'ok' },
    { name: 'electron', version: '28.0.0', status: 'ok' },
    { name: 'drizzle-orm', version: '0.29.0', status: 'ok' },
    { name: 'react-hot-toast', version: '2.4.1', status: 'outdated' }
  ]
  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        Dependencies
      </div>
      {deps.map((d) => (
        <div
          key={d.name}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '4px 0',
            borderBottom: '1px solid rgba(255,255,255,0.04)'
          }}
        >
          <span
            style={{ fontSize: 12, color: 'var(--arix-text-primary)', fontFamily: 'monospace' }}
          >
            {d.name}
          </span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span
              style={{ fontSize: 10, color: 'var(--arix-text-secondary)', fontFamily: 'monospace' }}
            >
              {d.version}
            </span>
            <span
              style={{
                fontSize: 9,
                padding: '1px 4px',
                borderRadius: 3,
                background: d.status === 'ok' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                color: d.status === 'ok' ? 'var(--arix-success)' : 'var(--arix-warning)'
              }}
            >
              {d.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

export const SystemMonitors: React.FC = () => {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 16,
        padding: 16
      }}
    >
      <div
        style={{
          background: 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          borderRadius: 12,
          padding: 12
        }}
      >
        <PluginHealthMonitor />
      </div>
      <div
        style={{
          background: 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          borderRadius: 12,
          padding: 12
        }}
      >
        <ServiceMonitor />
      </div>
      <div
        style={{
          background: 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          borderRadius: 12,
          padding: 12
        }}
      >
        <ErrorDashboard />
      </div>
      <div
        style={{
          background: 'var(--arix-bg-elevated)',
          border: '1px solid var(--arix-border)',
          borderRadius: 12,
          padding: 12
        }}
      >
        <DependencyViewer />
      </div>
    </div>
  )
}
