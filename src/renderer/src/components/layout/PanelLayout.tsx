import React from 'react'
import { Topbar } from './Topbar'
import { StatusBar } from './StatusBar'
import { ActivityBar } from './ActivityBar'
import { Sidebar } from './Sidebar'
import { DockLayout } from './DockLayout'
import { QuickAccessBar } from './QuickAccessBar'
import { RightPanel } from './RightPanel'
import { BottomActivityPanel } from './BottomActivityPanel'
import { GlobalCommandPalette } from '../shared/GlobalCommandPalette'
import { KeyboardShortcutsModal } from '../shared/KeyboardShortcutsModal'
import { SpotlightSearch } from '../../modules/premium/SpotlightSearch'
import { OnboardingTour } from '../shared/OnboardingTour'
import { WhatsNewScreen } from '../../modules/feedback/WhatsNewScreen'
import { UpdateHighlights } from '../../modules/feedback/UpdateHighlights'
import { Toaster, toast } from 'react-hot-toast'

const APP_VERSION = '1.0.0'

interface PanelLayoutProps {
  themeMode: string
  rightPanelOpen: boolean
  bottomPanelOpen: boolean
  rightPanelWidth: number
  bottomPanelHeight: number
  activeModule: string
  activeDomain: string | null
  commandPaletteOpen: boolean
  spotlightOpen: boolean
  showWhatsNew: boolean
  onSetActiveDomain: (domain: string | null) => void
  onSetRightPanelOpen: (open: boolean) => void
  onSetBottomPanelOpen: (open: boolean) => void
  onSetRightPanelWidth: (width: number) => void
  onSetBottomPanelHeight: (height: number) => void
  onSetCommandPaletteOpen: (open: boolean) => void
  onSetSpotlightOpen: (open: boolean) => void
  onDismissWhatsNew: () => void
  centerCanvasMinWidth?: number
  children?: React.ReactNode
}

export const PanelLayout: React.FC<PanelLayoutProps> = ({
  themeMode,
  rightPanelOpen,
  bottomPanelOpen,
  rightPanelWidth,
  bottomPanelHeight,
  activeModule,
  activeDomain,
  commandPaletteOpen,
  spotlightOpen,
  showWhatsNew,
  onSetActiveDomain,
  onSetRightPanelOpen,
  onSetBottomPanelOpen,
  onSetRightPanelWidth,
  onSetBottomPanelHeight,
  onSetCommandPaletteOpen,
  onSetSpotlightOpen,
  onDismissWhatsNew,
  centerCanvasMinWidth = 400,
  children
}) => {
  const shouldShowInspector = !['home', 'browser', 'terminal', 'editor', 'whiteboard'].includes(
    activeModule
  )
  const shouldShowBottomPanel =
    ['terminal', 'editor', 'whiteboard', 'jobs', 'performance', 'system'].includes(activeModule) ||
    bottomPanelOpen
  const sidebarOpen = activeDomain !== null

  return (
    <>
      <GlobalCommandPalette
        open={commandPaletteOpen}
        onClose={() => onSetCommandPaletteOpen(false)}
      />
      <KeyboardShortcutsModal />
      <SpotlightSearch open={spotlightOpen} onClose={() => onSetSpotlightOpen(false)} />
      <OnboardingTour autoStart onComplete={() => {}} />
      {showWhatsNew && (
        <WhatsNewScreen
          version={APP_VERSION}
          onClose={onDismissWhatsNew}
          onSkip={onDismissWhatsNew}
          onNext={onDismissWhatsNew}
        />
      )}
      {showWhatsNew && (
        <UpdateHighlights
          version={APP_VERSION}
          onDismiss={onDismissWhatsNew}
          onViewDetails={onDismissWhatsNew}
        />
      )}
      <Topbar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minWidth: 0, minHeight: 0 }}>
        <ActivityBar
          onDomainChange={onSetActiveDomain}
          onModuleSelect={(moduleId) => {
            onSetActiveDomain(null)
            // Module selection is handled by the module's own navigation
          }}
        />
        {sidebarOpen && (
          <Sidebar activeDomain={activeDomain} onClose={() => onSetActiveDomain(null)} />
        )}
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
          <QuickAccessBar activeModule={activeModule} />
          <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minWidth: 0, minHeight: 0 }}>
            <div
              role="main"
              className="arix-panel-enter"
              style={{ flex: 1, overflow: 'hidden', minWidth: centerCanvasMinWidth, minHeight: 0 }}
            >
              {children || <DockLayout />}
            </div>
            {rightPanelOpen && shouldShowInspector && (
              <div
                style={{
                  width: rightPanelWidth,
                  minWidth: 280,
                  maxWidth: 500,
                  background: 'var(--arix-bg-surface)',
                  borderLeft: '1px solid var(--arix-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  flexShrink: 0
                }}
              >
                <RightPanel
                  activeModule={activeModule}
                  onClose={() => onSetRightPanelOpen(false)}
                  onResize={onSetRightPanelWidth}
                />
              </div>
            )}
          </div>
          {bottomPanelOpen && shouldShowBottomPanel && (
            <div
              style={{
                height: bottomPanelHeight,
                minHeight: 120,
                maxHeight: 400,
                background: 'var(--arix-bg-surface)',
                borderTop: '1px solid var(--arix-border)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                flexShrink: 0
              }}
            >
              <BottomActivityPanel
                activeModule={activeModule}
                onClose={() => onSetBottomPanelOpen(false)}
                onResize={onSetBottomPanelHeight}
              />
            </div>
          )}
        </div>
      </div>
      <StatusBar
        rightPanelOpen={rightPanelOpen}
        bottomPanelOpen={bottomPanelOpen}
        onToggleRightPanel={() => onSetRightPanelOpen(!rightPanelOpen)}
        onToggleBottomPanel={() => onSetBottomPanelOpen(!bottomPanelOpen)}
      />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'rgba(20, 16, 45, 0.95)',
            color: 'var(--arix-text-primary)',
            border: '1px solid var(--arix-border)',
            backdropFilter: 'blur(12px)'
          }
        }}
      />
    </>
  )
}
