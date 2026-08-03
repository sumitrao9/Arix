import React from 'react'
import { ChevronRight, Home } from 'lucide-react'

export interface BreadcrumbItem {
  label: string
  icon?: React.ReactNode
  onClick?: () => void
  isActive?: boolean
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[]
  maxItems?: number
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items, maxItems = 5 }) => {
  if (items.length === 0) return null

  const displayItems: BreadcrumbItem[] =
    items.length > maxItems
      ? [
          items[0],
          { label: '...', icon: <span style={{ fontSize: 12 }}>…</span> } as BreadcrumbItem,
          ...items.slice(items.length - maxItems + 2)
        ]
      : items

  return (
    <nav
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        fontSize: 10,
        color: 'var(--arix-text-secondary)'
      }}
    >
      {displayItems.map((item, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <ChevronRight size={10} color="var(--arix-text-secondary)" />}
          {item.onClick ? (
            <button
              onClick={item.onClick}
              style={{
                padding: 0,
                background: 'transparent',
                border: 'none',
                color: item.isActive ? '#fff' : 'var(--arix-text-secondary)',
                cursor: 'pointer',
                fontSize: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                fontWeight: item.isActive ? 600 : 400
              }}
            >
              {item.icon} {item.label}
            </button>
          ) : (
            <span
              style={{
                color: item.isActive ? '#fff' : 'var(--arix-text-secondary)',
                fontWeight: item.isActive ? 600 : 400,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'default'
              }}
            >
              {item.icon} {item.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  )
}
