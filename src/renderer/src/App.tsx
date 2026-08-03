import { Topbar } from './components/layout/Topbar'
import { Sidebar } from './components/layout/Sidebar'
import { DockLayout } from './components/layout/DockLayout'
import { StatusBar } from './components/layout/StatusBar'
import { RightPanel } from './components/layout/RightPanel'
import { BottomActivityPanel } from './components/layout/BottomActivityPanel'
import { useKeyboard } from './hooks/useKeyboard'
import { useUIStore } from './stores/ui.store'
import './styles/tokens.css'

import { useState, useEffect } from 'react'
import { Toaster, toast } from 'react-hot-toast'

import { KeyboardShortcutsModal } from './components/shared/KeyboardShortcutsModal'
import { ErrorBoundary } from './components/shared/ErrorBoundary'
import { OnboardingTour } from './components/shared/OnboardingTour'
import { GlobalCommandPalette } from './components/shared/GlobalCommandPalette'
import { SpotlightSearch } from './modules/premium/SpotlightSearch'
import { WhatsNewScreen } from './modules/feedback/WhatsNewScreen'
import { WelcomeDashboard } from './modules/feedback/WelcomeDashboard'
import { UpdateHighlights } from './modules/feedback/UpdateHighlights'

const APP_VERSION = '1.0.0'

export default function App() {
  useKeyboard()
  const {
    themeMode,
    accentColor,
    fontSize,
    activeModule,
    spotlightOpen,
    setSpotlightOpen,
    commandPaletteOpen,
    setCommandPaletteOpen
  } = useUIStore()

  const [showWhatsNew, setShowWhatsNew] = useState(
    () =>
      localStorage.getItem('arix-last-seen-version') !== APP_VERSION &&
      (localStorage.getItem('arix-onboarding-complete') === 'true' ||
        localStorage.getItem('arix-onboarding-skipped') === 'true')
  )
  const dismissWhatsNew = () => {
    localStorage.setItem('arix-last-seen-version', APP_VERSION)
    setShowWhatsNew(false)
  }

  // Show WelcomeDashboard when there are no leads and onboarding is complete
  const [showWelcome, setShowWelcome] = useState(false)
  useEffect(() => {
    async function checkLeads() {
      try {
        const leadList = (await (window as any).electron?.ipcRenderer.invoke('leads:list')) || []
        if (leadList.length === 0 && localStorage.getItem('arix-onboarding-complete') === 'true') {
          setShowWelcome(true)
        }
      } catch {
        /* silently ignore — welcome screen only shows if condition met */
      }
    }
    checkLeads()
  }, [])

  // App Lock startup protection states
  const [isAppLocked, setIsAppLocked] = useState(false)
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [lockPinInput, setLockPinInput] = useState('')
  const [lockError, setLockError] = useState('')

  useEffect(() => {
    const checkLockOnStartup = async () => {
      try {
        // @ts-ignore
        const enabled = await window.electron?.ipcRenderer.invoke('appLock:isEnabled')
        if (enabled) {
          setIsAppLocked(true)
        }
      } catch {}
    }
    checkLockOnStartup()
  }, [])

  const handleUnlockSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('appLock:validate', {
        pin: lockPinInput
      })
      if (res?.success) {
        setIsUnlocked(true)
        setLockPinInput('')
        setLockError('')
      } else {
        setLockError('Incorrect PIN code. Access denied.')
        setLockPinInput('')
      }
    } catch (err: any) {
      setLockError(err.message || 'Verification failed')
    }
  }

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
    try {
      const savedThemeId = localStorage.getItem('arix-theme-id') || 'opera-gx'
      document.documentElement.setAttribute('data-theme', savedThemeId)
      if (!localStorage.getItem('arix-theme-id')) {
        localStorage.setItem('arix-theme-id', 'opera-gx')
      }
    } catch (e) {
      console.error('Failed to initialize theme on startup:', e)
    }
  }, [])

  useEffect(() => {
    document.documentElement.style.setProperty('--arix-accent', accentColor)
    document.documentElement.style.setProperty('--arix-font-size', `${fontSize}px`)
  }, [accentColor, fontSize])

  useEffect(() => {
    // Listen to real-time prospect reply notifications
    const handleLeadReplied = (_event: any, data: any) => {
      if (data.isOptOut) {
        toast.error(
          `Unsubscribe request from ${data.businessName} (${data.email}) - Lead blacklisted.`,
          {
            duration: 6000
          }
        )
      } else {
        toast.success(
          `🎉 Reply received from ${data.businessName} (${data.email})! Campaign paused.`,
          {
            duration: 7000
          }
        )
      }
    }

    // @ts-ignore
    window.electron?.ipcRenderer.on('lead:replied', handleLeadReplied)
    return () => {
      // @ts-ignore
      window.electron?.ipcRenderer.removeAllListeners('lead:replied')
    }
  }, [])

  // Show right panel for modules that have contextual content
  const shouldShowInspector = activeModule !== 'home'

  if (isAppLocked && !isUnlocked) {
    return (
      <ErrorBoundary>
        <div
          className={`theme-${themeMode}`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            background: 'radial-gradient(circle at 50% 0%, #1a153a 0%, #080612 70%)',
            color: '#fff',
            fontFamily: 'Inter, system-ui, sans-serif'
          }}
        >
          <form
            onSubmit={handleUnlockSubmit}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 20,
              padding: 40,
              borderRadius: 24,
              background: 'rgba(26, 22, 56, 0.4)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(32px)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
              width: 320,
              textAlign: 'center'
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke={accentColor || '#6366f1'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Arix OS Locked</h2>
              <span style={{ fontSize: 12, color: '#a09cbb', marginTop: 4, display: 'block' }}>
                Please enter your security PIN to unlock
              </span>
            </div>

            <div style={{ width: '100%' }}>
              <input
                type="password"
                maxLength={6}
                autoFocus
                value={lockPinInput}
                onChange={(e) => setLockPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 12,
                  color: '#fff',
                  fontSize: 24,
                  textAlign: 'center',
                  letterSpacing: 8,
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              {lockError && (
                <span style={{ color: '#ef4444', fontSize: 11, marginTop: 8, display: 'block' }}>
                  {lockError}
                </span>
              )}
            </div>

            <button
              type="submit"
              style={{
                width: '100%',
                padding: '12px',
                background: accentColor || '#6366f1',
                border: 'none',
                borderRadius: 12,
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: 13,
                transition: 'opacity 0.2s'
              }}
            >
              Unlock Workspace
            </button>
          </form>
        </div>
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary>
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
        <GlobalCommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />
        <KeyboardShortcutsModal />
        <SpotlightSearch open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
        <OnboardingTour autoStart onComplete={() => {}} />
        {showWhatsNew && (
          <WhatsNewScreen
            version={APP_VERSION}
            onClose={dismissWhatsNew}
            onSkip={dismissWhatsNew}
            onNext={dismissWhatsNew}
          />
        )}
        {showWhatsNew && (
          <UpdateHighlights
            version={APP_VERSION}
            onDismiss={dismissWhatsNew}
            onViewDetails={dismissWhatsNew}
          />
        )}
        {showWelcome && (
          <WelcomeDashboard
            onGetStarted={() => setShowWelcome(false)}
            onShowTips={() => setShowWelcome(false)}
          />
        )}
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
            <div
              style={{ display: 'flex', flex: 1, overflow: 'hidden', minWidth: 0, minHeight: 0 }}
            >
              <div style={{ flex: 1, overflow: 'hidden', minWidth: 0, minHeight: 0 }}>
                <DockLayout />
              </div>
              {rightPanelOpen && shouldShowInspector && (
                <div
                  style={{
                    width: rightPanelWidth,
                    minWidth: 280,
                    maxWidth: 500,
                    background: 'var(--arix-bg-surface)',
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
                  background: 'var(--arix-bg-surface)',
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
    </ErrorBoundary>
  )
}
