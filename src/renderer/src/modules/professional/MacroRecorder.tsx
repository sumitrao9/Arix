import React, { useState, useRef, useEffect } from 'react'

interface MacroAction {
  type: 'click' | 'type' | 'key'
  target: string
  value?: string
  timestamp: number
}

export const MacroRecorder: React.FC = () => {
  const [recording, setRecording] = useState(false)
  const [macros, setMacros] = useState<Array<{ id: string; name: string; actions: MacroAction[] }>>(
    []
  )
  const [macroName, setMacroName] = useState('')
  const recordingRef = useRef<MacroAction[]>([])

  const startRecording = () => {
    setRecording(true)
    recordingRef.current = []
  }

  const stopRecording = () => {
    setRecording(false)
    if (recordingRef.current.length > 0 && macroName) {
      setMacros((m) => [
        ...m,
        { id: Date.now().toString(), name: macroName, actions: [...recordingRef.current] }
      ])
      setMacroName('')
    }
  }

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        Macros
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          className={`arix-btn arix-btn-sm ${recording ? 'arix-btn-primary' : ''}`}
          onClick={recording ? stopRecording : startRecording}
          style={
            recording ? { background: 'var(--arix-danger)', borderColor: 'var(--arix-danger)' } : {}
          }
        >
          {recording ? '⏹ Stop Recording' : '⏺ Record Macro'}
        </button>
        {!recording && macros.length > 0 && (
          <button className="arix-btn arix-btn-sm arix-btn-ghost" onClick={() => setMacros([])}>
            Clear All
          </button>
        )}
      </div>
      {recording && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--arix-danger)',
              animation: 'arix-shimmer 1s ease-in-out infinite'
            }}
          />
          <input
            value={macroName}
            onChange={(e) => setMacroName(e.target.value)}
            placeholder="Macro name..."
            style={{
              background: 'rgba(0,0,0,0.25)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              padding: '4px 8px',
              fontSize: 12,
              outline: 'none'
            }}
          />
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {macros.map((macro) => (
          <div
            key={macro.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 0',
              borderBottom: '1px solid rgba(255,255,255,0.04)'
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--arix-text-primary)' }}>
              {macro.name} ({macro.actions.length} actions)
            </span>
            <button className="arix-btn arix-btn-sm arix-btn-ghost">Play</button>
          </div>
        ))}
      </div>
    </div>
  )
}
