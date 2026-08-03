import React from 'react'

interface PanelCardProps {
  children: React.ReactNode
  gap?: number
}

export const PanelCard: React.FC<PanelCardProps> = ({ children, gap = 16 }) => (
  <div
    style={{
      padding: '16px 16px 24px 16px',
      display: 'flex',
      flexDirection: 'column',
      gap
    }}
  >
    {children}
  </div>
)
