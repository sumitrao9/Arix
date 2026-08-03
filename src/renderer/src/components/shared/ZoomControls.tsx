import React, { useState, useEffect, useRef } from 'react'
import { ZoomIn, ZoomOut, Minus, Maximize2, Minimize2, Monitor } from 'lucide-react'

interface ZoomControlsProps {
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
  zoomLevel?: number
}

export const ZoomControls: React.FC<ZoomControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onReset,
  zoomLevel
}) => {
  const [currentZoom, setCurrentZoom] = useState(zoomLevel || 100)

  useEffect(() => {
    if (zoomLevel !== undefined) {
      setCurrentZoom(zoomLevel)
    }
  }, [zoomLevel])

  const handleZoomIn = () => {
    const newZoom = currentZoom + 10
    setCurrentZoom(newZoom)
    onZoomIn()
  }

  const handleZoomOut = () => {
    const newZoom = Math.max(10, currentZoom - 10)
    setCurrentZoom(newZoom)
    onZoomOut()
  }

  const handleReset = () => {
    setCurrentZoom(100)
    onReset()
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        padding: '4px 6px',
        background: 'rgba(0,0,0,0.3)',
        border: '1px solid var(--arix-border)',
        borderRadius: 6
      }}
    >
      <button
        onClick={handleZoomOut}
        title="Zoom out (Ctrl+-)"
        style={{
          padding: 3,
          background: 'transparent',
          border: 'none',
          color: 'var(--arix-text-secondary)',
          cursor: 'pointer',
          fontSize: 10
        }}
      >
        <ZoomOut size={12} />
      </button>
      <div
        style={{
          fontSize: 10,
          color: 'var(--arix-text-secondary)',
          minWidth: 40,
          textAlign: 'center'
        }}
      >
        {currentZoom}%
      </div>
      <button
        onClick={handleZoomIn}
        title="Zoom in (Ctrl+Plus)"
        style={{
          padding: 3,
          background: 'transparent',
          border: 'none',
          color: 'var(--arix-text-secondary)',
          cursor: 'pointer',
          fontSize: 10
        }}
      >
        <ZoomIn size={12} />
      </button>
      <div style={{ width: 1, height: 16, background: 'var(--arix-border)', margin: '0 4px' }} />
      <button
        onClick={handleReset}
        title="Reset zoom (Ctrl+0)"
        style={{
          padding: 3,
          background: 'transparent',
          border: 'none',
          color: 'var(--arix-text-secondary)',
          cursor: 'pointer',
          fontSize: 10
        }}
      >
        <Minus size={12} />
      </button>
    </div>
  )
}

interface FocusModeToggleProps {
  isActive: boolean
  onToggle: (active: boolean) => void
}

export const FocusModeToggle: React.FC<FocusModeToggleProps> = ({ isActive, onToggle }) => {
  const [animate, setAnimate] = useState(false)

  const handleClick = () => {
    setAnimate(true)
    setTimeout(() => setAnimate(false), 300)
    onToggle(!isActive)
  }

  return (
    <button
      onClick={handleClick}
      title={isActive ? 'Exit focus mode (F9)' : 'Enter focus mode (F9)'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 10px',
        border: `1px solid ${isActive ? '#22c55e' : 'var(--arix-border)'}`,
        borderRadius: 6,
        color: isActive ? '#22c55e' : 'var(--arix-text-secondary)',
        fontSize: 10,
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 0.2s',
        transform: animate ? 'scale(1.05)' : 'scale(1)',
        background: isActive ? 'rgba(34,197,94,0.1)' : 'transparent'
      }}
    >
      <Monitor size={10} />
      {isActive ? 'Focus Mode Active' : 'Focus Mode'}
    </button>
  )
}

interface PanelFloatButtonProps {
  isFloating: boolean
  onToggle: () => void
}

export const PanelFloatButton: React.FC<PanelFloatButtonProps> = ({ isFloating, onToggle }) => {
  return (
    <button
      onClick={onToggle}
      title={isFloating ? 'Dock panel' : 'Float panel'}
      style={{
        padding: '4px 8px',
        border: '1px solid var(--arix-border)',
        borderRadius: 6,
        color: 'var(--arix-text-secondary)',
        fontSize: 10,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        opacity: isFloating ? 1 : 0.6,
        background: isFloating ? 'rgba(59,130,238,0.1)' : 'transparent'
      }}
    >
      {isFloating ? <Minimize2 size={10} color="#3b82f6" /> : <Maximize2 size={10} />}
      {isFloating ? 'Docked' : 'Float'}
    </button>
  )
}

interface ResizeHandleProps {
  onResize: (deltaX: number, deltaY: number) => void
  direction?: 'horizontal' | 'vertical'
  position?: 'left' | 'right' | 'top' | 'bottom'
}

export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  onResize,
  direction = 'horizontal',
  position = 'right'
}) => {
  const [isResizing, setIsResizing] = useState(false)
  const startPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true)
    startPos.current = { x: e.clientX, y: e.clientY }
    e.preventDefault()
  }

  useEffect(() => {
    if (!isResizing) return

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startPos.current.x
      const deltaY = e.clientY - startPos.current.y
      onResize(deltaX, deltaY)
    }

    const handleMouseUp = () => {
      setIsResizing(false)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing, onResize])

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        position: 'absolute',
        [position === 'right' ? 'right' : position === 'left' ? 'left' : 'top']: 0,
        [position === 'top' ? 'top' : position === 'bottom' ? 'bottom' : 'top']: 0,
        width: direction === 'horizontal' ? 4 : '100%',
        height: direction === 'vertical' ? 4 : '100%',
        background: isResizing ? 'var(--arix-accent)' : 'var(--arix-border)',
        cursor: direction === 'horizontal' ? 'col-resize' : 'row-resize',
        zIndex: 10,
        transition: 'background 0.15s'
      }}
    />
  )
}

interface ThemeToggleProps {
  theme: 'dark' | 'light' | 'auto'
  onThemeChange: (theme: 'dark' | 'light' | 'auto') => void
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onThemeChange }) => {
  const [isDragging, setIsDragging] = useState(false)

  const cycleTheme = () => {
    const order: ('dark' | 'light' | 'auto')[] = ['dark', 'light', 'auto']
    const currentIndex = order.indexOf(theme)
    onThemeChange(order[(currentIndex + 1) % order.length])
  }

  const getLabel = () => {
    if (theme === 'dark') return 'Dark'
    if (theme === 'light') return 'Light'
    return 'Auto'
  }

  const getIcon = () => {
    if (theme === 'dark') return '🌙'
    if (theme === 'light') return '☀️'
    return '🌓'
  }

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => {
      if (theme === 'auto') {
        const root = document.documentElement
        root.style.setProperty('--arix-theme-mode', e.matches ? 'dark' : 'light')
      }
    }
    mediaQuery.addEventListener('change', handler)

    return () => mediaQuery.removeEventListener('change', handler)
  }, [theme])

  return (
    <button
      onClick={cycleTheme}
      title={`Current theme: ${getLabel()}. Click to cycle.`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 8px',
        background: 'transparent',
        border: '1px solid var(--arix-border)',
        borderRadius: 6,
        color: 'var(--arix-text-secondary)',
        fontSize: 10,
        cursor: 'pointer'
      }}
      onMouseDown={(e) => {
        e.preventDefault()
        setIsDragging(false)
      }}
    >
      <span style={{ fontSize: 12 }}>{getIcon()}</span>
      {getLabel()}
    </button>
  )
}

export const HighContrastToggle: React.FC<{
  isEnabled: boolean
  onToggle: (enabled: boolean) => void
}> = ({ isEnabled, onToggle }) => {
  return (
    <button
      onClick={() => onToggle(!isEnabled)}
      title={isEnabled ? 'Disable high contrast mode' : 'Enable high contrast mode'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 8px',
        border: '1px solid var(--arix-border)',
        borderRadius: 6,
        color: isEnabled ? '#ffdf00' : 'var(--arix-text-secondary)',
        fontSize: 10,
        cursor: 'pointer',
        fontWeight: isEnabled ? 700 : 400,
        background: isEnabled ? 'rgba(255,223,0,0.1)' : 'transparent'
      }}
    >
      {isEnabled ? '♂' : '♀'} High Contrast
    </button>
  )
}
