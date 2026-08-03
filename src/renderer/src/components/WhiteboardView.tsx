import React, { lazy, Suspense } from 'react'

const Tldraw = lazy(() => import('tldraw').then((m) => ({ default: m.Tldraw })))
import 'tldraw/tldraw.css'
import { useUIStore } from '../stores/ui.store'

const loadingFallback = (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      color: 'var(--arix-text-secondary)',
      fontSize: 13
    }}
  >
    Loading whiteboard…
  </div>
)

export const WhiteboardView: React.FC = () => {
  const { themeMode } = useUIStore()

  return (
    <div
      style={{ width: '100%', height: '100%', position: 'relative' }}
      className={themeMode === 'dark' ? 'tldraw-theme-dark' : 'tldraw-theme-light'}
    >
      <Suspense fallback={loadingFallback}>
        <Tldraw {...({ darkMode: themeMode === 'dark', autoFocus: false } as any)} />
      </Suspense>
    </div>
  )
}
