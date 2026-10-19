import React from 'react'

/**
 * The single page frame every module panel sits in.
 *
 * Arix grew 78 panels that each hand-rolled their own header, padding and
 * scroll container across three different styling dialects, so no two sections
 * lined up. PanelShell owns that chrome once: header, actions, scroll body and
 * the loading / empty / error states panels previously reimplemented.
 *
 * Note this is distinct from PanelSection, which is the *card* used to group
 * content inside a panel. PanelShell is the page; PanelSection is a box on it.
 */
export interface PanelShellProps {
  title: string
  subtitle?: string
  icon?: React.ReactNode
  /** Buttons and controls rendered at the trailing edge of the header. */
  actions?: React.ReactNode
  /** Optional secondary row under the header (filters, tabs, search). */
  toolbar?: React.ReactNode
  children?: React.ReactNode
  loading?: boolean
  /** Renders an error state in place of children. */
  error?: string | null
  /** Renders an empty state in place of children when true. */
  empty?: boolean
  emptyMessage?: string
  /** Set false for panels that manage their own scrolling (canvases, tables). */
  scroll?: boolean
  className?: string
}

const Centered: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex-1 flex items-center justify-center p-8 text-center">{children}</div>
)

export const PanelShell: React.FC<PanelShellProps> = ({
  title,
  subtitle,
  icon,
  actions,
  toolbar,
  children,
  loading = false,
  error = null,
  empty = false,
  emptyMessage = 'Nothing here yet.',
  scroll = true,
  className = ''
}) => {
  let body: React.ReactNode
  if (loading) {
    body = (
      <Centered>
        <div
          className="h-7 w-7 rounded-full border-2 border-transparent animate-spin"
          style={{ borderTopColor: 'var(--arix-accent)', borderRightColor: 'var(--arix-accent)' }}
          role="status"
          aria-label="Loading"
        />
      </Centered>
    )
  } else if (error) {
    body = (
      <Centered>
        <div>
          <p className="text-sm font-medium" style={{ color: 'var(--arix-danger)' }}>
            Something went wrong
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--arix-text-secondary)' }}>
            {error}
          </p>
        </div>
      </Centered>
    )
  } else if (empty) {
    body = (
      <Centered>
        <p className="text-sm" style={{ color: 'var(--arix-text-secondary)' }}>
          {emptyMessage}
        </p>
      </Centered>
    )
  } else {
    body = children
  }

  return (
    <div
      className={`h-full flex flex-col min-h-0 ${className}`}
      style={{ background: 'var(--arix-surface-tint)', color: 'var(--arix-text-primary)' }}
    >
      <header
        className="flex items-start justify-between gap-4 px-6 py-4 shrink-0"
        style={{ borderBottom: '1px solid var(--arix-border)' }}
      >
        <div className="min-w-0">
          <h1
            className="text-base font-semibold flex items-center gap-2 truncate"
            style={{ color: 'var(--arix-text-primary)' }}
          >
            {icon}
            <span className="truncate">{title}</span>
          </h1>
          {subtitle && (
            <p className="text-xs mt-1" style={{ color: 'var(--arix-text-secondary)' }}>
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </header>

      {toolbar && (
        <div
          className="px-6 py-2 shrink-0 flex items-center gap-2"
          style={{ borderBottom: '1px solid var(--arix-border)' }}
        >
          {toolbar}
        </div>
      )}

      <div
        className={`flex-1 min-h-0 ${scroll ? 'overflow-y-auto' : 'overflow-hidden'} flex flex-col`}
      >
        {body}
      </div>
    </div>
  )
}

export default PanelShell
