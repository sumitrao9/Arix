import React from 'react'
import {
  GitBranch,
  RefreshCw,
  Radio,
  CheckCircle,
  Video,
  PanelRight,
  PanelBottom
} from 'lucide-react'

interface StatusBarProps {
  rightPanelOpen: boolean
  bottomPanelOpen: boolean
  onToggleRightPanel: () => void
  onToggleBottomPanel: () => void
}

export const StatusBar: React.FC<StatusBarProps> = ({
  rightPanelOpen,
  bottomPanelOpen,
  onToggleRightPanel,
  onToggleBottomPanel
}) => {
  const itemStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 11,
    padding: '0 8px',
    cursor: 'pointer',
    height: '100%',
    color: 'var(--arix-text-secondary)',
    transition: 'background 0.2s'
  }

  const activePanelStyle = {
    ...itemStyle,
    background: 'rgba(255,255,255,0.1)',
    color: 'var(--arix-text-primary)'
  }

  return (
    <div
      style={{
        height: 26,
        background: '#09090b',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 8px',
        fontFamily: 'Inter, sans-serif'
      }}
    >
      {/* Left Side */}
      <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
        <div style={itemStyle}>
          <GitBranch size={13} />
          <span>main*</span>
        </div>
        <div style={itemStyle}>
          <RefreshCw size={12} />
          <span>2</span>
          <span>0</span>
        </div>
        <div style={itemStyle}>
          <span>Launchpad</span>
        </div>
        <div style={itemStyle}>
          <Radio size={13} />
          <span>Live Share</span>
        </div>
        <div style={itemStyle}>
          <span>Git Graph</span>
        </div>
      </div>

      {/* Right Side */}
      <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
        <div style={itemStyle}>Ln 24, Col 15</div>
        <div style={itemStyle}>Spaces: 2</div>
        <div style={itemStyle}>UTF-8</div>
        <div style={itemStyle}>LF</div>
        <div style={{ ...itemStyle, color: '#e2e0ed' }}>
          <span>{'{ }'} TypeScript React</span>
        </div>
        <div style={itemStyle}>
          <CheckCircle size={12} color="#10b981" />
          <span>Prettier</span>
        </div>
        {/* Panel toggles - VS Code style */}
        <div
          style={rightPanelOpen ? activePanelStyle : itemStyle}
          onClick={onToggleRightPanel}
          onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseOut={(e) =>
            (e.currentTarget.style.background = rightPanelOpen
              ? 'rgba(255,255,255,0.1)'
              : 'transparent')
          }
        >
          <PanelRight size={13} />
        </div>
        <div
          style={bottomPanelOpen ? activePanelStyle : itemStyle}
          onClick={onToggleBottomPanel}
          onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseOut={(e) =>
            (e.currentTarget.style.background = bottomPanelOpen
              ? 'rgba(255,255,255,0.1)'
              : 'transparent')
          }
        >
          <PanelBottom size={13} />
        </div>
        <div style={{ ...itemStyle, color: '#f59e0b' }}>
          <Video size={13} />
          <span>Go Live</span>
        </div>
      </div>
    </div>
  )
}
