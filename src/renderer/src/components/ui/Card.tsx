import * as React from 'react'
import { cn } from '@renderer/lib/utils'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string
  headerActions?: React.ReactNode
  hover?: boolean
  glass?: boolean
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, title, children, headerActions, hover, glass, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'rounded-lg border bg-card text-card-foreground shadow-sm',
          hover && 'hover:shadow-md transition-shadow',
          glass && 'bg-background/80 backdrop-blur-sm',
          className
        )}
        {...props}
      >
        {title && (
          <div className="flex items-center justify-between p-4 pb-2">
            <h3 className="text-sm font-semibold leading-none tracking-tight">{title}</h3>
            {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
          </div>
        )}
        <div className={cn('p-4 pt-0', title && 'pt-2')}>{children}</div>
      </div>
    )
  }
)
Card.displayName = 'Card'

export { Card }
