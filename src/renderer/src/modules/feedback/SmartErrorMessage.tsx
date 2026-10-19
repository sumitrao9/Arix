import React, { useState } from 'react'
import { AlertTriangle, XCircle, Info, RefreshCw, HelpCircle, Check } from 'lucide-react'

type ErrorCategory = 'network' | 'validation' | 'permission' | 'timeout' | 'unknown'

interface Suggestion {
  text: string
  action: () => void
}

interface SmartErrorMessageProps {
  title?: string
  message: string
  category?: ErrorCategory
  suggestions?: Suggestion[]
  onRetry?: () => void
  onDismiss?: () => void
  retryLabel?: string
  showIcon?: boolean
}

const categoryConfig = {
  network: {
    icon: AlertTriangle,
    color: 'var(--arix-warning)',
    bg: 'rgba(245,158,11,0.1)',
    border: 'rgba(245,158,11,0.25)',
    label: 'Network Error'
  },
  validation: {
    icon: XCircle,
    color: 'var(--arix-danger)',
    bg: 'rgba(239,68,68,0.1)',
    border: 'rgba(239,68,68,0.25)',
    label: 'Validation Error'
  },
  permission: {
    icon: Info,
    color: '#0a84ff',
    bg: 'rgba(10,132,255,0.1)',
    border: 'rgba(10,132,255,0.25)',
    label: 'Permission Denied'
  },
  timeout: {
    icon: AlertTriangle,
    color: 'var(--arix-warning)',
    bg: 'rgba(245,158,11,0.1)',
    border: 'rgba(245,158,11,0.25)',
    label: 'Request Timeout'
  },
  unknown: {
    icon: HelpCircle,
    color: '#86868b',
    bg: 'rgba(134,134,139,0.1)',
    border: 'rgba(134,134,139,0.25)',
    label: 'Error'
  }
}

export const SmartErrorMessage: React.FC<SmartErrorMessageProps> = ({
  title,
  message,
  category = 'unknown',
  suggestions = [],
  onRetry,
  onDismiss,
  retryLabel = 'Retry',
  showIcon = true
}) => {
  const [retrying, setRetrying] = useState(false)
  const config = categoryConfig[category]
  const Icon = config.icon

  const handleRetry = async () => {
    setRetrying(true)
    try {
      await onRetry?.()
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div
      style={{
        background: config.bg,
        border: `1px solid ${config.border}`,
        borderRadius: 10,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 10
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        {showIcon && (
          <Icon size={18} color={config.color} style={{ flexShrink: 0, marginTop: 2 }} />
        )}
        <div style={{ flex: 1 }}>
          {title && (
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#fff',
                marginBottom: 4
              }}
            >
              {title}
            </div>
          )}
          <p
            style={{
              margin: 0,
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              lineHeight: 1.5
            }}
          >
            {message}
          </p>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            style={{
              padding: 2,
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <XCircle size={14} />
          </button>
        )}
      </div>
      {suggestions.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            paddingLeft: showIcon ? 28 : 0
          }}
        >
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={s.action}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 8px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid transparent',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                cursor: 'pointer',
                fontSize: 11,
                textAlign: 'left',
                width: '100%'
              }}
            >
              <Check size={10} color={config.color} />
              {s.text}
            </button>
          ))}
        </div>
      )}
      {onRetry && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            paddingLeft: showIcon ? 28 : 0
          }}
        >
          <button
            onClick={handleRetry}
            disabled={retrying}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '6px 12px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              cursor: retrying ? 'default' : 'pointer',
              fontSize: 11,
              fontWeight: 500,
              opacity: retrying ? 0.6 : 1
            }}
          >
            <RefreshCw
              size={10}
              style={{ animation: retrying ? 'arix-spin 0.8s linear infinite' : 'none' }}
            />
            {retrying ? 'Retrying...' : retryLabel}
          </button>
        </div>
      )}
    </div>
  )
}
