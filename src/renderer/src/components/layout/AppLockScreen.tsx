import React, { useState } from 'react'
import { X } from 'lucide-react'
import { ErrorBoundary } from '../shared/ErrorBoundary'
import { useUIStore } from '../../stores/ui.store'

interface AppLockScreenProps {
  accentColor: string
  onUnlock: (pin: string) => Promise<{ success: boolean; error?: string }>
}

export const AppLockScreen: React.FC<AppLockScreenProps> = ({ accentColor, onUnlock }) => {
  const [lockPinInput, setLockPinInput] = useState('')
  const [lockError, setLockError] = useState('')

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const result = await onUnlock(lockPinInput)
    if (result.success) {
      setLockPinInput('')
      setLockError('')
    } else {
      setLockError(result.error || 'Incorrect PIN code. Access denied.')
      setLockPinInput('')
    }
  }

  return (
    <ErrorBoundary>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          background:
            'radial-gradient(ellipse at 50% -20%, rgba(139, 92, 246, 0.15) 0%, transparent 50%), radial-gradient(circle at 50% 0%, var(--arix-bg-2) 0%, var(--arix-bg) 70%)',
          color: 'var(--arix-on-accent)',
          fontFamily: 'Inter, system-ui, sans-serif'
        }}
      >
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
            padding: 40,
            borderRadius: 24,
            background: 'rgba(26, 22, 56, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(32px)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
            width: 320,
            textAlign: 'center'
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(99, 102, 241, 0.1)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke={accentColor || 'var(--arix-accent)'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Arix OS Locked</h2>
            <span
              style={{
                fontSize: 12,
                color: 'var(--arix-text-secondary)',
                marginTop: 4,
                display: 'block'
              }}
            >
              Please enter your security PIN to unlock
            </span>
          </div>

          <div style={{ width: '100%' }}>
            <input
              type="password"
              maxLength={6}
              autoFocus
              value={lockPinInput}
              onChange={(e) => setLockPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="••••••"
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(0, 0, 0, 0.4)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 12,
                color: 'var(--arix-on-accent)',
                fontSize: 24,
                textAlign: 'center',
                letterSpacing: 8,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
            {lockError && (
              <span
                style={{
                  color: 'var(--arix-danger)',
                  fontSize: 11,
                  marginTop: 8,
                  display: 'block'
                }}
              >
                {lockError}
              </span>
            )}
          </div>

          <button
            type="submit"
            style={{
              width: '100%',
              padding: '12px',
              background: accentColor || 'var(--arix-accent)',
              border: 'none',
              borderRadius: 12,
              color: 'var(--arix-on-accent)',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: 13,
              transition: 'opacity 0.2s'
            }}
          >
            Unlock Workspace
          </button>
        </form>
      </div>
    </ErrorBoundary>
  )
}
