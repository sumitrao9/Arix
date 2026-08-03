import * as React from 'react'
import { type VariantProps } from 'class-variance-authority'
import { cn } from '@renderer/lib/utils'
import { badgeVariants } from './badge-variants'

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => {
    return <span ref={ref} className={cn(badgeVariants({ variant, className }))} {...props} />
  }
)
Badge.displayName = 'Badge'

export { Badge }
