import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useKeyboard } from './hooks/useKeyboard'
import { useUIStore } from './stores/ui.store'
import { AppLockScreen } from './components/layout/AppLockScreen'
import { PanelLayout } from './components/layout/PanelLayout'
import { MODULES } from './shell/module-registry'
import { useSystemAccent, isFollowingSystemAccent, getTintStrength } from './theme/useSystemAccent'
import './styles/tokens.css'

const rightRegionModuleIds = new Set(MODULES.filter((m) => m.region === 'right').map((m) => m.id))
const bottomRegionModuleIds = new Set(MODULES.filter((m) => m.region === 'bottom').map((m) => m.id))

const APP_VERSION = '1.0.0'

export default function App() {
  useKeyboard()
  const { themeMode, accentColor, fontSize, setThemeMode, setAccentColor, setFontSize } =
    useUIStore()
  const activeModule = useUIStore((s) => s.activeModule)

  const [showWhatsNew, setShowWhatsNew] = useState(() => {
    try {
      return (
        localStorage.getItem('arix-last-seen-version') !== APP_VERSION &&
        (localStorage.getItem('arix-onboarding-complete') === 'true' ||
          localStorage.getItem('arix-onboarding-skipped') === 'true')
      )
    } catch {
      return false
    }
  })

  const [isAppLocked, setIsAppLocked] = useState(false)
  const [isUnlocked, setIsUnlocked] = useState(false)

  useEffect(() => {
    const checkLockOnStartup = async () => {
      try {
        const enabled = await window.arix?.appLockIsEnabled()
        if (enabled) {
          setIsAppLocked(true)
        }
      } catch {}
    }
    checkLockOnStartup()
  }, [])

  const handleUnlock = async (pin: string) => {
    try {
      const res = await window.arix?.appLockValidate(pin)
      if (res?.success) {
        setIsUnlocked(true)
        return { success: true }
      }
      return { success: false, error: 'Incorrect PIN code. Access denied.' }
    } catch (err: any) {
      return { success: false, error: err.message || 'Verification failed' }
    }
  }

  // Panel state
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
  const [spotlightOpen, setSpotlightOpen] = useState(false)

  const [activeDomain, setActiveDomain] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem('arix-active-domain')
      return saved === 'null' ? null : saved || null
    } catch {
      return null
    }
  })

  // Persist panel state
  useEffect(() => {
    try {
      localStorage.setItem('arix-active-domain', String(activeDomain))
    } catch {}
  }, [activeDomain])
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

  // Modules assigned to the inspector rail (region: 'right') or the console
  // strip (region: 'bottom') open that panel automatically so the user sees
  // content immediately instead of a closed rail.
  useEffect(() => {
    if (rightRegionModuleIds.has(activeModule)) {
      setRightPanelOpen(true)
    }
    if (bottomRegionModuleIds.has(activeModule)) {
      setBottomPanelOpen(true)
    }
  }, [activeModule])

  // Auto-collapse panels on window resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1000 && rightPanelOpen) setRightPanelOpen(false)
      if (window.innerHeight < 600 && bottomPanelOpen) setBottomPanelOpen(false)
    }
    window.addEventListener('resize', handleResize)
    handleResize()
    return () => window.removeEventListener('resize', handleResize)
  }, [rightPanelOpen, bottomPanelOpen])

  // Theme init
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

  // Accent settings live in localStorage so the Settings panel can change them
  // without threading state through the store; it announces edits with the
  // 'arix-accent-settings-changed' event.
  const [followSystemAccent, setFollowSystemAccent] = useState(isFollowingSystemAccent)
  const [tintStrength, setTintStrength] = useState(getTintStrength)

  useEffect(() => {
    const reread = (): void => {
      setFollowSystemAccent(isFollowingSystemAccent())
      setTintStrength(getTintStrength())
    }
    window.addEventListener('arix-accent-settings-changed', reread)
    return () => window.removeEventListener('arix-accent-settings-changed', reread)
  }, [])

  // When following the OS, the derived palette owns --arix-accent; the manual
  // colour would otherwise overwrite it on every render.
  useSystemAccent(followSystemAccent, tintStrength)

  useEffect(() => {
    if (!followSystemAccent) {
      document.documentElement.style.setProperty('--arix-accent', accentColor)
    }
    document.documentElement.style.setProperty('--arix-font-size', `${fontSize}px`)
  }, [accentColor, fontSize, followSystemAccent])

  // Real-time reply notifications
  useEffect(() => {
    const handleLeadReplied = (data: any) => {
      if (data.isOptOut) {
        toast.error(
          `Unsubscribe request from ${data.businessName} (${data.email}) - Lead blacklisted.`,
          { duration: 6000 }
        )
      } else {
        toast.success(
          `🎉 Reply received from ${data.businessName} (${data.email})! Campaign paused.`,
          { duration: 7000 }
        )
      }
    }
    // Typed subscription via the preload bridge; returns an unsubscribe fn.
    return window.arix?.onLeadReplied(handleLeadReplied)
  }, [])

  if (isAppLocked && !isUnlocked) {
    return <AppLockScreen accentColor={accentColor} onUnlock={handleUnlock} />
  }

  const dismissWhatsNew = () => {
    localStorage.setItem('arix-last-seen-version', APP_VERSION)
    setShowWhatsNew(false)
  }

  return (
    <div
      className={`theme-${themeMode}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background: 'var(--arix-bg)',
        overflow: 'hidden',
        position: 'relative'
      }}
    >
      <PanelLayout
        themeMode={themeMode}
        rightPanelOpen={rightPanelOpen}
        bottomPanelOpen={bottomPanelOpen}
        rightPanelWidth={rightPanelWidth}
        bottomPanelHeight={bottomPanelHeight}
        activeModule={activeModule}
        activeDomain={activeDomain}
        commandPaletteOpen={useUIStore.getState().commandPaletteOpen}
        spotlightOpen={spotlightOpen}
        showWhatsNew={showWhatsNew}
        onSetActiveDomain={setActiveDomain}
        onSetRightPanelOpen={setRightPanelOpen}
        onSetBottomPanelOpen={setBottomPanelOpen}
        onSetRightPanelWidth={setRightPanelWidth}
        onSetBottomPanelHeight={setBottomPanelHeight}
        onSetCommandPaletteOpen={(open) => useUIStore.getState().setCommandPaletteOpen(open)}
        onSetSpotlightOpen={useUIStore.getState().setSpotlightOpen}
        onDismissWhatsNew={dismissWhatsNew}
        centerCanvasMinWidth={400}
      />
    </div>
  )
}
