import * as React from 'react'
import { cn } from '@renderer/lib/utils'

export interface TabsProps {
  tabs: Array<{
    id: string
    label: string
    icon?: React.ReactNode
    count?: number
    closeable?: boolean
  }>
  value: string
  onChange: (value: string) => void
  onCloseTab?: (id: string) => void
  className?: string
}

const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  ({ className, tabs, value, onChange, onCloseTab, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1 rounded-lg bg-muted p-1 text-muted-foreground',
          className
        )}
        {...props}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              value === tab.id
                ? 'bg-background text-foreground shadow-sm'
                : 'hover:bg-background/50'
            )}
            onClick={() => onChange(tab.id)}
          >
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            {tab.label}
            {tab.count !== undefined && (
              <span className="ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
                {tab.count}
              </span>
            )}
            {tab.closeable && onCloseTab && (
              <span
                className="ml-1 rounded-full p-0.5 hover:bg-accent"
                onClick={(e) => {
                  e.stopPropagation()
                  onCloseTab(tab.id)
                }}
              >
                &times;
              </span>
            )}
          </button>
        ))}
      </div>
    )
  }
)
Tabs.displayName = 'Tabs'

export { Tabs }
