import { Topbar } from './components/layout/Topbar'
import { Sidebar } from './components/layout/Sidebar'
import { DockLayout } from './components/layout/DockLayout'
import { CommandPalette } from './components/shared/CommandPalette'
import { StatusBar } from './components/layout/StatusBar'
import { RightPanel } from './components/layout/RightPanel'
import { BottomActivityPanel } from './components/layout/BottomActivityPanel'
import { useKeyboard } from './hooks/useKeyboard'
import { useUIStore } from './stores/ui.store'
import './styles/tokens.css'

import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'

import { KeyboardShortcutsModal } from './components/shared/KeyboardShortcutsModal'

export default function App() {
  useKeyboard()
  const { themeMode, accentColor, fontSize, activeModule } = useUIStore()
  // Collapse panels by default or load from localStorage
  const [rightPanelOpen, setRightPanelOpen] = useState(() => {
    try {
      return localStorage.getItem('arix-right-panel-open') === 'true'
    } catch {
      return false
    }
  })
  const [bottomPanelOpen, setBottomPanelOpen] = useState(() => {
    try {
      return localStorage.getItem('arix-bottom-panel-open') === 'true'
    } catch {
      return false
    }
  })
  const [bottomPanelHeight, setBottomPanelHeight] = useState(() => {
    try {
      return Number(localStorage.getItem('arix-bottom-panel-height')) || 200
    } catch {
      return 200
    }
  })
  const [rightPanelWidth, setRightPanelWidth] = useState(() => {
    try {
      return Number(localStorage.getItem('arix-right-panel-width')) || 320
    } catch {
      return 320
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('arix-right-panel-open', String(rightPanelOpen))
    } catch {}
  }, [rightPanelOpen])

  useEffect(() => {
    try {
      localStorage.setItem('arix-bottom-panel-open', String(bottomPanelOpen))
    } catch {}
  }, [bottomPanelOpen])

  useEffect(() => {
    try {
      localStorage.setItem('arix-bottom-panel-height', String(bottomPanelHeight))
    } catch {}
  }, [bottomPanelHeight])

  useEffect(() => {
    try {
      localStorage.setItem('arix-right-panel-width', String(rightPanelWidth))
    } catch {}
  }, [rightPanelWidth])

  // Auto-collapse panels when window is narrow to keep workspace usable
  useEffect(() => {
    const handleResize = () => {
      const windowWidth = window.innerWidth
      // Auto-collapse right panel if window is narrower than 1000px
      if (windowWidth < 1000 && rightPanelOpen) {
        setRightPanelOpen(false)
      }
      // Auto-collapse bottom panel if window is shorter than 600px
      if (window.innerHeight < 600 && bottomPanelOpen) {
        setBottomPanelOpen(false)
      }
    }

    window.addEventListener('resize', handleResize)
    handleResize() // Check on initial load
    return () => window.removeEventListener('resize', handleResize)
  }, [rightPanelOpen, bottomPanelOpen])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode)
    document.documentElement.style.setProperty('--arix-accent', accentColor)
    document.documentElement.style.setProperty('--arix-font-size', `${fontSize}px`)
  }, [themeMode, accentColor, fontSize])

  useEffect(() => {
    // Listen to real-time prospect reply notifications
    const handleLeadReplied = (_event: any, data: any) => {
      const toastClass = require('react-hot-toast').default
      if (data.isOptOut) {
        toastClass.error(`Unsubscribe request from ${data.businessName} (${data.email}) - Lead blacklisted.`, {
          duration: 6000
        })
      } else {
        toastClass.success(`🎉 Reply received from ${data.businessName} (${data.email})! Campaign paused.`, {
          duration: 7000
        })
      }
    }

    // @ts-ignore
    window.electron?.ipcRenderer.on('lead:replied', handleLeadReplied)
    return () => {
      // @ts-ignore
      window.electron?.ipcRenderer.off('lead:replied', handleLeadReplied)
    }
  }, [])

  // Only show inspector if we have a valid active module that needs context
  const shouldShowInspector = [
    'leads',
    'jobs',
    'browser',
    'campaigns',
    'discovery',
    'settings'
  ].includes(activeModule)

  return (
    <div
      className={`theme-${themeMode}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background:
          themeMode === 'dark'
            ? 'radial-gradient(circle at 50% 0%, #1a153a 0%, #0d0a1b 70%)'
            : 'radial-gradient(circle at 50% 0%, #e0e7ff 0%, #f3f4f6 70%)',
        overflow: 'hidden'
      }}
    >
      <CommandPalette />
      <KeyboardShortcutsModal />
      <Topbar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minWidth: 0, minHeight: 0 }}>
        <Sidebar />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            overflow: 'hidden',
            minWidth: 0,
            minHeight: 0
          }}
        >
          <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minWidth: 0, minHeight: 0 }}>
            <div style={{ flex: 1, overflow: 'hidden', minWidth: 0, minHeight: 0 }}>
              <DockLayout />
            </div>
            {rightPanelOpen && shouldShowInspector && (
              <div
                style={{
                  width: rightPanelWidth,
                  minWidth: 280,
                  maxWidth: 500,
                  background: 'rgba(26, 22, 56, 0.4)',
                  borderLeft: '1px solid var(--arix-border)',
                  backdropFilter: 'blur(16px)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  flexShrink: 0
                }}
              >
                <RightPanel
                  activeModule={activeModule}
                  onClose={() => setRightPanelOpen(false)}
                  onResize={(width) => setRightPanelWidth(width)}
                />
              </div>
            )}
          </div>
          {bottomPanelOpen && (
            <div
              style={{
                height: bottomPanelHeight,
                minHeight: 120,
                maxHeight: 400,
                background: 'rgba(26, 22, 56, 0.4)',
                borderTop: '1px solid var(--arix-border)',
                backdropFilter: 'blur(16px)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                flexShrink: 0
              }}
            >
              <BottomActivityPanel
                activeModule={activeModule}
                onClose={() => setBottomPanelOpen(false)}
                onResize={(height) => setBottomPanelHeight(height)}
              />
            </div>
          )}
        </div>
      </div>
      <StatusBar
        rightPanelOpen={rightPanelOpen}
        bottomPanelOpen={bottomPanelOpen}
        onToggleRightPanel={() => setRightPanelOpen(!rightPanelOpen)}
        onToggleBottomPanel={() => setBottomPanelOpen(!bottomPanelOpen)}
      />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'rgba(20, 16, 45, 0.95)',
            color: '#fff',
            border: '1px solid var(--arix-border)',
            backdropFilter: 'blur(12px)'
          }
        }}
      />
    </div>
  )
}
