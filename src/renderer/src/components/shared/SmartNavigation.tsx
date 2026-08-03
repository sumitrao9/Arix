import React, { useState, useEffect } from 'react'
import { History, ArrowRight, Clock, Trash2, Zap } from 'lucide-react'
import { useGlobalSearchStore, NavigationEntry } from '../../stores/search.store'

interface SmartNavigationProps {
  onNavigate: (entry: NavigationEntry) => void
}

export const SmartNavigation: React.FC<SmartNavigationProps> = ({ onNavigate }) => {
  const { navigationHistory, clearNavigationHistory, loadNavigationHistory } =
    useGlobalSearchStore()
  const [showSmartSuggestions, setShowSmartSuggestions] = useState(false)

  useEffect(() => {
    loadNavigationHistory()
  }, [])

  const smartSuggestions = navigationHistory.slice(0, 10).sort((a, b) => {
    const scoreA = (a.metadata?.visitCount || 1) * 0.7 + (1 / (Date.now() - a.timestamp + 1)) * 0.3
    const scoreB = (b.metadata?.visitCount || 1) * 0.7 + (1 / (Date.now() - b.timestamp + 1)) * 0.3
    return scoreB - scoreA
  })

  if (navigationHistory.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 10
        }}
      >
        <History size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
        <p>No navigation history yet</p>
        <p style={{ fontSize: 9, opacity: 0.6 }}>
          Start navigating between modules to build your history
        </p>
      </div>
    )
  }

  return (
    <div style={{ padding: 4 }}>
      <div
        style={{
          padding: '4px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--arix-border)',
          marginBottom: 4
        }}
      >
        <span
          style={{
            fontSize: 9,
            fontWeight: 600,
            color: 'var(--arix-text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Zap size={9} /> Smart Navigation
        </span>
        <button
          onClick={clearNavigationHistory}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 9,
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Trash2 size={9} /> Clear
        </button>
      </div>

      {showSmartSuggestions && (
        <div
          style={{
            padding: '6px 12px',
            borderBottom: '1px solid var(--arix-border)',
            marginBottom: 4
          }}
        >
          <div
            style={{ fontSize: 9, fontWeight: 600, color: 'var(--arix-accent)', marginBottom: 4 }}
          >
            Suggested for You
          </div>
          {smartSuggestions.slice(0, 5).map((entry) => (
            <div
              key={entry.id}
              onClick={() => onNavigate(entry)}
              style={{
                padding: '4px 8px',
                cursor: 'pointer',
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 10,
                color: '#fff',
                transition: 'background 0.1s'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <Clock size={9} color="var(--arix-text-secondary)" />
              <span style={{ flex: 1 }}>{entry.label}</span>
              <span style={{ fontSize: 8, color: 'var(--arix-text-secondary)' }}>
                {entry.metadata?.visitCount || 1}x
              </span>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={() => setShowSmartSuggestions(!showSmartSuggestions)}
        style={{
          width: '100%',
          padding: '4px 12px',
          background: 'transparent',
          border: 'none',
          color: 'var(--arix-accent)',
          cursor: 'pointer',
          fontSize: 9,
          textAlign: 'left',
          display: 'flex',
          alignItems: 'center',
          gap: 4
        }}
      >
        <Zap size={9} /> {showSmartSuggestions ? 'Hide' : 'Show'} smart suggestions
      </button>

      {navigationHistory.slice(0, 20).map((entry) => (
        <div
          key={entry.id}
          onClick={() => onNavigate(entry)}
          style={{
            padding: '6px 12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--arix-bg-surface)',
            borderBottom: '1px solid rgba(255,255,255,0.03)',
            transition: 'background 0.1s'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--arix-bg-surface)')}
        >
          <Clock size={9} color="var(--arix-text-secondary)" />
          <ArrowRight size={9} color="var(--arix-text-secondary)" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                color: '#fff',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {entry.label}
            </div>
            <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>{entry.module}</div>
          </div>
          <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)', whiteSpace: 'nowrap' }}>
            {new Date(entry.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span>
        </div>
      ))}
    </div>
  )
}
