import React from 'react'
import { Sparkles, Rocket, Zap, Shield, Palette, Globe } from 'lucide-react'

interface WelcomeDashboardProps {
  userName?: string
  onGetStarted?: () => void
  onShowTips?: () => void
  features?: {
    title: string
    description: string
    icon: React.ReactNode
  }[]
}

const DEFAULT_FEATURES = [
  {
    title: 'Smart Search',
    description: 'Find anything instantly with universal search across all modules.',
    icon: <Sparkles size={20} color="var(--arix-accent)" />
  },
  {
    title: 'Quick Actions',
    description: 'Execute common tasks faster with keyboard shortcuts and command palette.',
    icon: <Zap size={20} color="var(--arix-warning)" />
  },
  {
    title: 'Secure by Default',
    description: 'Enterprise-grade security with encrypted data and role-based access.',
    icon: <Shield size={20} color="var(--arix-success)" />
  },
  {
    title: 'Beautiful Themes',
    description: 'Customize the look and feel with multiple themes and color schemes.',
    icon: <Palette size={20} color="#a855f7" />
  },
  {
    title: 'Global Access',
    description: 'Access your workspace from anywhere with cloud sync and offline mode.',
    icon: <Globe size={20} color="#0a84ff" />
  }
]

export const WelcomeDashboard: React.FC<WelcomeDashboardProps> = ({
  userName = 'User',
  onGetStarted,
  onShowTips,
  features = DEFAULT_FEATURES
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100%',
        padding: '48px 24px',
        textAlign: 'center',
        gap: 24
      }}
    >
      <div
        style={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, rgba(10,132,255,0.2), rgba(168,85,247,0.2))',
          border: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 8
        }}
      >
        <Rocket size={36} color="var(--arix-accent)" />
      </div>

      <div>
        <h1
          style={{
            margin: 0,
            fontSize: 28,
            fontWeight: 700,
            color: '#fff',
            letterSpacing: '-0.5px'
          }}
        >
          Welcome{userName ? `, ${userName}` : ''}
        </h1>
        <p
          style={{
            margin: '8px 0 0 0',
            fontSize: 13,
            color: 'var(--arix-text-secondary)',
            maxWidth: 400,
            lineHeight: 1.5
          }}
        >
          Get started with Arix. Explore powerful features to boost your productivity.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 12,
          width: '100%',
          maxWidth: 600
        }}
      >
        {features.map((feature) => (
          <div
            key={feature.title}
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              alignItems: 'flex-start',
              transition: 'all 0.2s ease',
              cursor: 'default'
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: 'rgba(255,255,255,0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {feature.icon}
            </div>
            <h4 style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#fff' }}>
              {feature.title}
            </h4>
            <p
              style={{
                margin: 0,
                fontSize: 11,
                color: 'var(--arix-text-secondary)',
                lineHeight: 1.4
              }}
            >
              {feature.description}
            </p>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        {onGetStarted && (
          <button
            onClick={onGetStarted}
            style={{
              padding: '10px 24px',
              background: 'var(--arix-accent)',
              border: 'none',
              borderRadius: 8,
              color: '#fff',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              transition: 'all 0.15s ease',
              boxShadow: '0 4px 12px rgba(10,132,255,0.3)'
            }}
          >
            Get Started
          </button>
        )}
        {onShowTips && (
          <button
            onClick={onShowTips}
            style={{
              padding: '10px 24px',
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              color: 'var(--arix-text-primary)',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              transition: 'all 0.15s ease'
            }}
          >
            Show Tips
          </button>
        )}
      </div>
    </div>
  )
}
