import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  Terminal,
  Play,
  Square,
  Monitor,
  Cpu,
  HardDrive,
  RefreshCw,
  Shield,
  ShieldOff,
  AlertTriangle
} from 'lucide-react'

interface ProcessInfo {
  pid: number
  name: string
  cpu?: number
  memory?: number
  status?: string
}

interface AppInfo {
  name: string
  path: string
}

export const SystemPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'terminal' | 'processes' | 'apps' | 'screen'>(
    'terminal'
  )

  // Safety state
  const [safetyMode, setSafetyMode] = useState<'armed' | 'disarmed'>('disarmed')
  const [dryRun, setDryRun] = useState(false)
  const [showSafetyConfirm, setShowSafetyConfirm] = useState(false)
  const [pendingAction, setPendingAction] = useState<{ type: string; details: string } | null>(null)

  // Terminal state
  const [terminalInput, setTerminalInput] = useState('')
  const [terminalOutput, setTerminalOutput] = useState<string[]>([
    'Welcome to Arix System Terminal. Type a command and press Enter.'
  ])
  const [isTerminalRunning, setIsTerminalRunning] = useState(false)

  // Process state
  const [processes, setProcesses] = useState<ProcessInfo[]>([])
  const [isLoadingProcesses, setIsLoadingProcesses] = useState(false)

  // Apps state
  const [apps, setApps] = useState<AppInfo[]>([])
  const [isLoadingApps, setIsLoadingApps] = useState(false)
  const [launchPath, setLaunchPath] = useState('')

  // Screen capture state
  const [screenshotPath, setScreenshotPath] = useState<string | null>(null)
  const [isCapturing, setIsCapturing] = useState(false)

  const loadProcesses = async () => {
    setIsLoadingProcesses(true)
    try {
      // @ts-ignore
      const result = await window.electron?.ipcRenderer.invoke('process:list')
      setProcesses(result || [])
    } catch (e) {
      console.error(e)
    }
    setIsLoadingProcesses(false)
  }

  const loadApps = async () => {
    setIsLoadingApps(true)
    try {
      // @ts-ignore
      const result = await window.electron?.ipcRenderer.invoke('app:list')
      setApps(result || [])
    } catch (e) {
      console.error(e)
    }
    setIsLoadingApps(false)
  }

  const requestSafetyConfirmation = (type: string, details: string): boolean => {
    if (safetyMode === 'disarmed') {
      toast.error('System control is DISARMED. Arm safety mode to perform this action.')
      return false
    }

    if (dryRun) {
      toast(`Dry-run: would ${type} — ${details}`)
      return false
    }

    return true
  }

  const handleTerminalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const command = terminalInput.trim()
    if (!command || isTerminalRunning) return

    setTerminalOutput((prev) => [...prev, `> ${command}`])
    setTerminalInput('')
    setIsTerminalRunning(true)

    try {
      // @ts-ignore
      const result = await window.electron?.ipcRenderer.invoke('shell:execute', {
        command,
        mode: 'cmd',
        timeoutMs: 30000
      })

      const output = result.stdout || result.stderr || ''
      const lines = output.split('\n').filter(Boolean)

      if (lines.length > 0) {
        setTerminalOutput((prev) => [...prev, ...lines])
      } else {
        setTerminalOutput((prev) => [...prev, `(exit code: ${result.exitCode ?? 'unknown'})`])
      }

      if (result.timedOut) {
        setTerminalOutput((prev) => [...prev, '[Command timed out after 30s]'])
      }
    } catch (e: any) {
      setTerminalOutput((prev) => [...prev, `Error: ${e.message}`])
    }

    setIsTerminalRunning(false)
  }

  const handleKillProcess = async (pid: number) => {
    if (!requestSafetyConfirmation('kill process', `PID ${pid}`)) return
    try {
      // @ts-ignore
      const result = await window.electron?.ipcRenderer.invoke('process:kill', { pid })
      if (result.success) {
        toast.success(`Process ${pid} killed`)
        loadProcesses()
      } else {
        toast.error(`Failed to kill process: ${result.error}`)
      }
    } catch (e: any) {
      toast.error('Failed to kill process: ' + e.message)
    }
  }

  const handleLaunchApp = async () => {
    if (!launchPath.trim()) return
    if (!requestSafetyConfirmation('launch application', launchPath.trim())) return
    try {
      // @ts-ignore
      const result = await window.electron?.ipcRenderer.invoke('app:launch', launchPath.trim())
      if (result.success) {
        toast.success(`Launched: ${launchPath} (PID: ${result.pid})`)
        setLaunchPath('')
      } else {
        toast.error(`Failed to launch: ${result.error}`)
      }
    } catch (e: any) {
      toast.error('Launch failed: ' + e.message)
    }
  }

  const handleScreenCapture = async () => {
    setIsCapturing(true)
    try {
      // @ts-ignore
      const result = await window.electron?.ipcRenderer.invoke('screen:capture')
      if (result.success) {
        setScreenshotPath(result.path)
        toast.success('Screenshot captured')
      } else {
        toast.error('Capture failed: ' + result.error)
      }
    } catch (e: any) {
      toast.error('Capture failed: ' + e.message)
    }
    setIsCapturing(false)
  }

  const tabStyle = (tab: string) => ({
    padding: '8px 14px',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
    border: 'none',
    borderRadius: 6,
    background: activeTab === tab ? 'var(--arix-accent)' : 'rgba(255,255,255,0.04)',
    color: activeTab === tab ? 'var(--arix-on-accent)' : 'var(--arix-text-secondary)',
    transition: 'all 0.2s'
  })

  useEffect(() => {
    if (activeTab === 'processes') loadProcesses()
    if (activeTab === 'apps') loadApps()
  }, [activeTab])

  return (
    <div
      style={{
        padding: 16,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        color: 'var(--arix-text-primary)',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Shield size={16} style={{ color: 'var(--arix-accent)' }} />
        <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>System Control</h1>
        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginLeft: 8 }}>
          PC automation & desktop control
        </span>
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        <button style={tabStyle('terminal')} onClick={() => setActiveTab('terminal')}>
          <Terminal size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
          Terminal
        </button>
        <button style={tabStyle('processes')} onClick={() => setActiveTab('processes')}>
          <Cpu size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
          Processes
        </button>
        <button style={tabStyle('apps')} onClick={() => setActiveTab('apps')}>
          <HardDrive size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
          Apps
        </button>
        <button style={tabStyle('screen')} onClick={() => setActiveTab('screen')}>
          <Monitor size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
          Screen
        </button>
      </div>

      {/* Safety Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: safetyMode === 'armed' ? 'rgba(239,68,68,0.1)' : 'rgba(255,255,255,0.03)',
          border: `1px solid ${safetyMode === 'armed' ? 'rgba(239,68,68,0.3)' : 'rgba(255,255,255,0.06)'}`,
          borderRadius: 8
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {safetyMode === 'armed' ? (
            <Shield size={14} style={{ color: 'var(--arix-danger)' }} />
          ) : (
            <ShieldOff size={14} style={{ color: 'var(--arix-text-secondary)' }} />
          )}
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: safetyMode === 'armed' ? 'var(--arix-danger)' : 'var(--arix-text-primary)'
            }}
          >
            {safetyMode === 'armed'
              ? 'ARMED — Actions will execute immediately'
              : 'DISARMED — System control is locked'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            Dry Run
          </label>
          <button
            onClick={() => setSafetyMode(safetyMode === 'armed' ? 'disarmed' : 'armed')}
            style={{
              padding: '4px 12px',
              background: safetyMode === 'armed' ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)',
              border: `1px solid ${safetyMode === 'armed' ? 'rgba(239,68,68,0.4)' : 'rgba(34,197,94,0.4)'}`,
              color: safetyMode === 'armed' ? 'var(--arix-danger)' : 'var(--arix-success)',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 10,
              fontWeight: 700
            }}
          >
            {safetyMode === 'armed' ? 'DISARM' : 'ARM'}
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          background: 'rgba(0,0,0,0.3)',
          borderRadius: 8,
          border: '1px solid rgba(255,255,255,0.06)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {activeTab === 'terminal' && (
          <>
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: 12,
                fontFamily: 'Consolas, Monaco, monospace',
                fontSize: 11,
                lineHeight: 1.6,
                color: 'var(--arix-text-primary)'
              }}
            >
              {terminalOutput.map((line, i) => (
                <div key={i} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {line}
                </div>
              ))}
            </div>
            <form
              onSubmit={handleTerminalSubmit}
              style={{
                display: 'flex',
                gap: 8,
                padding: '8px 12px',
                borderTop: '1px solid rgba(255,255,255,0.06)',
                background: 'rgba(0,0,0,0.2)'
              }}
            >
              <span
                style={{
                  color: 'var(--arix-accent)',
                  fontFamily: 'Consolas, Monaco, monospace',
                  fontSize: 12
                }}
              >
                {'>'}
              </span>
              <input
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                placeholder="Enter command..."
                disabled={isTerminalRunning}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--arix-text-primary)',
                  fontSize: 11,
                  fontFamily: 'Consolas, Monaco, monospace',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={isTerminalRunning}
                style={{
                  padding: '4px 12px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  color: 'var(--arix-on-accent)',
                  borderRadius: 4,
                  cursor: isTerminalRunning ? 'not-allowed' : 'pointer',
                  fontSize: 10,
                  fontWeight: 600
                }}
              >
                {isTerminalRunning ? 'Running...' : 'Run'}
              </button>
            </form>
          </>
        )}

        {activeTab === 'processes' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                Running Processes ({processes.length})
              </span>
              <button
                onClick={loadProcesses}
                style={{
                  padding: '4px 10px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <RefreshCw size={10} /> Refresh
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {processes.slice(0, 50).map((proc) => (
                <div
                  key={proc.pid}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    background: 'rgba(0,0,0,0.2)',
                    borderRadius: 4,
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      {proc.name}
                    </div>
                    <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                      PID: {proc.pid} {proc.cpu ? `· CPU: ${proc.cpu}%` : ''}{' '}
                      {proc.memory ? `· MEM: ${proc.memory}%` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() => handleKillProcess(proc.pid)}
                    style={{
                      padding: '2px 8px',
                      background: 'rgba(239,68,68,0.15)',
                      border: '1px solid rgba(239,68,68,0.3)',
                      color: 'var(--arix-danger)',
                      borderRadius: 3,
                      cursor: 'pointer',
                      fontSize: 9,
                      fontWeight: 600
                    }}
                  >
                    Kill
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'apps' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <input
                value={launchPath}
                onChange={(e) => setLaunchPath(e.target.value)}
                placeholder="Enter app path or command (e.g. calc, notepad, code)"
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 11,
                  outline: 'none'
                }}
              />
              <button
                onClick={handleLaunchApp}
                style={{
                  padding: '8px 14px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  color: 'var(--arix-on-accent)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <Play size={12} /> Launch
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                Installed Apps ({apps.length})
              </span>
              <button
                onClick={loadApps}
                style={{
                  padding: '4px 10px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <RefreshCw size={10} /> Refresh
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {apps.slice(0, 50).map((app, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    background: 'rgba(0,0,0,0.2)',
                    borderRadius: 4,
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      {app.name}
                    </div>
                    <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                      {app.path}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setLaunchPath(app.path)
                      handleLaunchApp()
                    }}
                    style={{
                      padding: '2px 8px',
                      background: 'rgba(34,197,94,0.15)',
                      border: '1px solid rgba(34,197,94,0.3)',
                      color: 'var(--arix-success)',
                      borderRadius: 3,
                      cursor: 'pointer',
                      fontSize: 9,
                      fontWeight: 600
                    }}
                  >
                    Launch
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'screen' && (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
              padding: 20
            }}
          >
            {screenshotPath && (
              <img
                src={`file://${screenshotPath}`}
                alt="Screenshot"
                style={{
                  maxWidth: '100%',
                  maxHeight: '60%',
                  borderRadius: 8,
                  border: '1px solid rgba(255,255,255,0.08)'
                }}
              />
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={handleScreenCapture}
                disabled={isCapturing}
                style={{
                  padding: '10px 20px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  color: 'var(--arix-on-accent)',
                  borderRadius: 8,
                  cursor: isCapturing ? 'not-allowed' : 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <Monitor size={14} />
                {isCapturing ? 'Capturing...' : 'Capture Screen'}
              </button>
              {screenshotPath && (
                <button
                  onClick={() => setScreenshotPath(null)}
                  style={{
                    padding: '10px 16px',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: 'var(--arix-text-primary)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 12
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
