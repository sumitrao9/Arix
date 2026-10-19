import React, { Component, ErrorInfo, ReactNode } from 'react'
import { SmartErrorMessage } from '../../modules/feedback/SmartErrorMessage'

interface Props {
  children?: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
  /**
   * Fits the fallback inside its parent (height: 100%) instead of the
   * viewport (height: 100vh). Use this whenever the boundary wraps a single
   * dock tab or region panel rather than the whole app -- otherwise a panel
   * crashing inside a narrow inspector rail renders a full-height overlay
   * that blows out the layout around it.
   */
  compact?: boolean
  /** Shown in the compact fallback so it's clear which panel crashed. */
  label?: string
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.props.onError?.(error, errorInfo)
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: this.props.compact ? '100%' : '100vh',
            gap: 16,
            padding: 24,
            background: 'var(--arix-bg-surface)',
            color: 'var(--arix-text-primary)',
            overflow: 'auto'
          }}
        >
          <div style={{ fontSize: this.props.compact ? 28 : 48 }}>⚠️</div>
          <h1 style={{ fontSize: this.props.compact ? 14 : 20, fontWeight: 700 }}>
            {this.props.label ? `${this.props.label} crashed` : 'Something went wrong'}
          </h1>
          <div style={{ width: '100%', maxWidth: 440 }}>
            <SmartErrorMessage
              title="Unexpected error"
              message={this.state.error?.message || 'An unexpected error occurred'}
              category="unknown"
              onRetry={async () => this.setState({ hasError: false, error: null })}
              retryLabel="Reload this panel"
            />
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
