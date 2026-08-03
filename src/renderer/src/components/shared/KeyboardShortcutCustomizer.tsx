import React, { useState, useEffect } from 'react'
import { useUIStore } from '../../stores/ui.store'
import { SHORTCUTS, comboLabel, eventToCombo, comboToString, parseCombo } from '../../lib/shortcuts'

export const KeyboardShortcutCustomizer: React.FC = () => {
  const customShortcuts = useUIStore((s) => s.customShortcuts) as Record<string, string>
  const setCustomShortcuts = useUIStore((s) => s.setCustomShortcuts) as (
    s: Record<string, string>
  ) => void

  const [recordingId, setRecordingId] = useState<string | null>(null)
  const [conflict, setConflict] = useState<string | null>(null)

  // Capture next keydown when recording
  useEffect(() => {
    if (!recordingId) return
    const handler = (e: KeyboardEvent) => {
      e.preventDefault()
      const combo = comboToString(eventToCombo(e))
      // Reject bare modifier presses
      if (['mod', 'shift', 'alt', 'control', 'meta'].includes(combo.split('+').pop() || '')) {
        return
      }
      // Check for conflicts with other shortcuts
      const conflictDef = SHORTCUTS.find(
        (def) => def.id !== recordingId && (customShortcuts?.[def.id] || def.defaultCombo) === combo
      )
      if (conflictDef) {
        setConflict(`${comboLabel(combo)} is already used by "${conflictDef.label}"`)
        return
      }
      const updated = { ...(customShortcuts || {}) }
      if (SHORTCUTS.find((d) => d.id === recordingId)?.defaultCombo === combo) {
        delete updated[recordingId]
      } else {
        updated[recordingId] = combo
      }
      setCustomShortcuts(updated)
      setConflict(null)
      setRecordingId(null)
    }
    window.addEventListener('keydown', handler, { capture: true })
    return () => window.removeEventListener('keydown', handler, { capture: true })
  }, [recordingId, customShortcuts, setCustomShortcuts])

  const reset = () => {
    setCustomShortcuts({})
    setConflict(null)
  }

  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#fff' }}>
            Keyboard Shortcuts
          </h2>
          <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            Click a shortcut to rebind it. Press Escape to cancel recording.
          </span>
        </div>
        <button
          onClick={reset}
          style={{
            padding: '6px 12px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 12
          }}
        >
          Reset to defaults
        </button>
      </div>

      {conflict && (
        <div
          style={{
            padding: '8px 12px',
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 6,
            color: '#fca5a5',
            fontSize: 12
          }}
        >
          {conflict}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6
        }}
      >
        {SHORTCUTS.filter((d) => d.customizable).map((def) => {
          const current = customShortcuts?.[def.id] || def.defaultCombo
          const isRecording = recordingId === def.id
          return (
            <div
              key={def.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.05)',
                borderRadius: 8
              }}
            >
              <span style={{ fontSize: 12, color: 'var(--arix-text-primary)' }}>{def.label}</span>
              <button
                onClick={() => {
                  setConflict(null)
                  setRecordingId(isRecording ? null : def.id)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation()
                    setRecordingId(null)
                  }
                }}
                style={{
                  background: isRecording ? 'var(--arix-accent)' : 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 4,
                  padding: '4px 10px',
                  fontSize: 11,
                  color: isRecording ? '#fff' : '#fff',
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  cursor: 'pointer',
                  minWidth: 90,
                  textAlign: 'center'
                }}
              >
                {isRecording ? 'Press keys…' : comboLabel(current)}
                {customShortcuts?.[def.id] && !isRecording ? ' ✎' : ''}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default KeyboardShortcutCustomizer
