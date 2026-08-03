import React, { useState, useEffect, useRef } from 'react'
import { Mic, Play, Square, Save, Trash2, CheckCircle2 } from 'lucide-react'

interface MacroStep {
  id: string
  type: 'click' | 'input' | 'scroll' | 'wait'
  target?: string
  value?: string
  timestamp: number
}

interface SavedMacro {
  id: string
  name: string
  steps: MacroStep[]
  createdAt: number
}

const STORAGE_KEY = 'arix-keyboard-macros'

export const KeyboardMacroPlayground: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false)
  const [steps, setSteps] = useState<MacroStep[]>([])
  const [macros, setMacros] = useState<SavedMacro[]>([])
  const [macroName, setMacroName] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const recorderRef = useRef<number | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setMacros(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  const persistMacros = (next: SavedMacro[]) => {
    setMacros(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const startRecording = () => {
    setSteps([])
    setIsRecording(true)
    const startTime = Date.now()

    const handler = (e: MouseEvent | KeyboardEvent) => {
      const step: MacroStep = {
        id: `step-${Date.now()}`,
        type: 'click',
        target: (e.target as HTMLElement)?.tagName || 'unknown',
        timestamp: Date.now() - startTime
      }
      setSteps((prev) => [...prev, step])
    }

    document.addEventListener('click', handler, true)
    recorderRef.current = window.setTimeout(() => {
      document.removeEventListener('click', handler, true)
      setIsRecording(false)
    }, 10000)
  }

  const stopRecording = () => {
    if (recorderRef.current) clearTimeout(recorderRef.current)
    document.removeEventListener('click', () => {}, true)
    setIsRecording(false)
  }

  const saveMacro = () => {
    if (!macroName.trim() || steps.length === 0) return
    const macro: SavedMacro = {
      id: `macro-${Date.now()}`,
      name: macroName.trim(),
      steps,
      createdAt: Date.now()
    }
    persistMacros([...macros, macro])
    setSteps([])
    setMacroName('')
  }

  const playMacro = async (macro: SavedMacro) => {
    setIsPlaying(true)
    for (const step of macro.steps) {
      await new Promise((resolve) => setTimeout(resolve, 300))
    }
    setIsPlaying(false)
  }

  const deleteMacro = (id: string) => {
    persistMacros(macros.filter((m) => m.id !== id))
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Mic size={14} /> Macro Playground
      </div>

      <div
        style={{
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 8,
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {!isRecording ? (
            <button
              onClick={startRecording}
              style={{
                padding: '8px 12px',
                background: '#ef4444',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Mic size={12} /> Record
            </button>
          ) : (
            <button
              onClick={stopRecording}
              style={{
                padding: '8px 12px',
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Square size={12} /> Stop
            </button>
          )}
          <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
            {isRecording ? `Recording... ${steps.length} steps` : `${steps.length} steps recorded`}
          </span>
        </div>

        {steps.length > 0 && (
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center'
            }}
          >
            <input
              value={macroName}
              onChange={(e) => setMacroName(e.target.value)}
              placeholder="Macro name"
              style={{
                flex: 1,
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: '#fff',
                fontSize: 12,
                outline: 'none'
              }}
            />
            <button
              onClick={saveMacro}
              style={{
                padding: '8px 12px',
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Save size={12} /> Save
            </button>
          </div>
        )}

        <div
          style={{
            maxHeight: 100,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            fontSize: 10,
            color: 'var(--arix-text-secondary)'
          }}
        >
          {steps.map((step, idx) => (
            <div key={step.id} style={{ display: 'flex', gap: 8 }}>
              <span style={{ opacity: 0.5 }}>#{idx + 1}</span>
              <span>{step.type}</span>
              <span style={{ opacity: 0.6 }}>{step.target}</span>
              <span style={{ marginLeft: 'auto' }}>{step.timestamp}ms</span>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 6
        }}
      >
        {macros.length === 0 && (
          <div
            style={{
              padding: 16,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            No saved macros. Record and save a macro to get started.
          </div>
        )}
        {macros.map((macro) => (
          <div
            key={macro.id}
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              padding: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--arix-text-primary)'
                }}
              >
                {macro.name}
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)'
                }}
              >
                {macro.steps.length} steps
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => playMacro(macro)}
                disabled={isPlaying}
                style={{
                  padding: '4px 8px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 4,
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <Play size={10} /> Run
              </button>
              <button
                onClick={() => deleteMacro(macro.id)}
                style={{
                  padding: '4px 8px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 4,
                  color: '#ef4444',
                  cursor: 'pointer',
                  fontSize: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <Trash2 size={10} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
