import React from 'react'
import { Check, X, AlertCircle } from 'lucide-react'

type ValidationState = 'idle' | 'valid' | 'invalid' | 'validating'

interface InlineValidationProps {
  state?: ValidationState
  message?: string
  showIcon?: boolean
  animate?: boolean
}

export const InlineValidation: React.FC<InlineValidationProps> = ({
  state = 'idle',
  message,
  showIcon = true,
  animate = true
}) => {
  if (state === 'idle' && !message) return null

  const config = {
    valid: {
      color: 'var(--arix-success)',
      bg: 'rgba(34,197,94,0.08)',
      border: 'rgba(34,197,94,0.2)',
      icon: Check
    },
    invalid: {
      color: 'var(--arix-danger)',
      bg: 'rgba(239,68,68,0.08)',
      border: 'rgba(239,68,68,0.2)',
      icon: X
    },
    validating: {
      color: '#0a84ff',
      bg: 'rgba(10,132,255,0.08)',
      border: 'rgba(10,132,255,0.2)',
      icon: AlertCircle
    }
  }

  const c = config[state]
  const Icon = c.icon

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 8px',
        background: c.bg,
        border: `1px solid ${c.border}`,
        borderRadius: 6,
        fontSize: 11,
        color: c.color,
        animation: animate && state === 'validating' ? 'arix-shake 0.4s ease-out' : 'none',
        transition: 'all 0.2s ease'
      }}
    >
      {showIcon && (
        <Icon
          size={12}
          style={{
            flexShrink: 0,
            animation: state === 'validating' ? 'arix-spin 0.8s linear infinite' : 'none'
          }}
        />
      )}
      {message && <span>{message}</span>}
    </div>
  )
}
