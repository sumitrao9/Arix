import React, { Component, ErrorInfo, ReactNode } from 'react'
import { SmartErrorMessage } from '../../modules/feedback/SmartErrorMessage'

interface Props {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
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
            height: '100vh',
            gap: 16,
            padding: 24,
            background: 'var(--arix-bg-surface)',
            color: 'var(--arix-text-primary)'
          }}
        >
          <div style={{ fontSize: 48 }}>⚠️</div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Something went wrong</h1>
          <div style={{ width: '100%', maxWidth: 440 }}>
            <SmartErrorMessage
              title="Unexpected error"
              message={this.state.error?.message || 'An unexpected error occurred'}
              category="unknown"
              onRetry={async () => this.setState({ hasError: false, error: null })}
              retryLabel="Try Again"
            />
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
