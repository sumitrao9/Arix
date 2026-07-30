import React from 'react'
import { Tldraw } from 'tldraw'
import 'tldraw/tldraw.css'
import { useUIStore } from '../stores/ui.store'

export const WhiteboardView: React.FC = () => {
  const { themeMode } = useUIStore()

  return (
    <div
      style={{ width: '100%', height: '100%', position: 'relative' }}
      className={themeMode === 'dark' ? 'tldraw-theme-dark' : 'tldraw-theme-light'}
    >
      <Tldraw {...({ darkMode: themeMode === 'dark', autoFocus: false } as any)} />
    </div>
  )
}
