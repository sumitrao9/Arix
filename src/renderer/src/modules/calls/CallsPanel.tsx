import React, { useState, useEffect } from 'react'
import { randomInt, pickRandom, clearAllSampleData } from '../../lib/sample-data'
import {
  Phone,
  PhoneCall,
  Mic,
  Square,
  Play,
  Trash2,
  FileText,
  MessageSquare,
  CheckCircle2
} from 'lucide-react'

interface CallLog {
  id: string
  leadName: string
  phoneNumber: string
  duration: number
  timestamp: number
  status: 'completed' | 'missed' | 'voicemail'
  transcription?: string
  sentiment?: 'positive' | 'neutral' | 'negative'
}

interface CallScript {
  id: string
  name: string
  steps: string[]
}

const CALLS_KEY = 'arix-call-logs'
const SCRIPTS_KEY = 'arix-call-scripts'

export const CallsPanel: React.FC = () => {
  const [callLogs, setCallLogs] = useState<CallLog[]>([])
  const [scripts, setScripts] = useState<CallScript[]>([])
  const [activeTab, setActiveTab] = useState<'logs' | 'scripts'>('logs')
  const [isRecording, setIsRecording] = useState(false)
  const [leadName, setLeadName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [scriptName, setScriptName] = useState('')
  const [scriptSteps, setScriptSteps] = useState('')

  useEffect(() => {
    try {
      const rawCalls = localStorage.getItem(CALLS_KEY)
      if (rawCalls) setCallLogs(JSON.parse(rawCalls))
      const rawScripts = localStorage.getItem(SCRIPTS_KEY)
      if (rawScripts) setScripts(JSON.parse(rawScripts))
    } catch {
      // ignore
    }
  }, [])

  const persistCallLogs = (next: CallLog[]) => {
    setCallLogs(next)
    localStorage.setItem(CALLS_KEY, JSON.stringify(next))
  }

  const persistScripts = (next: CallScript[]) => {
    setScripts(next)
    localStorage.setItem(SCRIPTS_KEY, JSON.stringify(next))
  }

  const simulateCall = () => {
    if (!leadName.trim() || !phoneNumber.trim()) return
    const call: CallLog = {
      id: `call-${Date.now()}`,
      leadName: leadName.trim() + ' (sample)',
      phoneNumber: phoneNumber.trim(),
      // Sample record: this panel has no telephony backend, so duration,
      // status and sentiment are generated. Labelled as sample in the UI
      // rather than presented as a real call.
      duration: randomInt(60, 660),
      timestamp: Date.now(),
      status: Math.random() > 0.3 ? 'completed' : 'missed',
      transcription: 'Hello, this is a simulated call transcription...',
      sentiment: pickRandom(['positive', 'neutral', 'negative'] as const)
    }
    persistCallLogs([call, ...callLogs])
    setLeadName('')
    setPhoneNumber('')
  }

  const addScript = () => {
    if (!scriptName.trim() || !scriptSteps.trim()) return
    const script: CallScript = {
      id: `script-${Date.now()}`,
      name: scriptName.trim(),
      steps: scriptSteps.split('\n').filter(Boolean)
    }
    persistScripts([...scripts, script])
    setScriptName('')
    setScriptSteps('')
  }

  const deleteScript = (id: string) => {
    persistScripts(scripts.filter((s) => s.id !== id))
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const sentimentColor = (sentiment?: string) => {
    switch (sentiment) {
      case 'positive':
        return 'var(--arix-success)'
      case 'negative':
        return 'var(--arix-danger)'
      default:
        return 'var(--arix-warning)'
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}
      >
        <Phone size={18} /> Voice & Call Recording
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '1px solid var(--arix-border)'
        }}
      >
        <button
          onClick={() => setActiveTab('logs')}
          style={{
            padding: '8px 12px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'logs' ? '2px solid var(--arix-accent)' : 'none',
            color: activeTab === 'logs' ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: activeTab === 'logs' ? 600 : 400
          }}
        >
          Call Logs ({callLogs.length})
        </button>
        <button
          onClick={() => setActiveTab('scripts')}
          style={{
            padding: '8px 12px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'scripts' ? '2px solid var(--arix-accent)' : 'none',
            color: activeTab === 'scripts' ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: activeTab === 'scripts' ? 600 : 400
          }}
        >
          Call Scripts ({scripts.length})
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {activeTab === 'logs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                <PhoneCall size={14} /> Log Call
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Lead name"
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-primary)',
                    fontSize: 12,
                    outline: 'none'
                  }}
                />
                <input
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Phone number"
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 6,
                    color: 'var(--arix-text-primary)',
                    fontSize: 12,
                    outline: 'none'
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  onClick={() => setIsRecording(!isRecording)}
                  style={{
                    padding: '8px 12px',
                    background: isRecording ? 'var(--arix-danger)' : 'var(--arix-accent)',
                    color: 'var(--arix-on-accent)',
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
                  {isRecording ? <Square size={12} /> : <Mic size={12} />}
                  {isRecording ? 'Stop Recording' : 'Start Recording'}
                </button>
                <button
                  onClick={simulateCall}
                  style={{
                    padding: '8px 12px',
                    background: 'var(--arix-success)',
                    color: 'var(--arix-on-accent)',
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 600
                  }}
                >
                  Log sample call
                </button>
                {callLogs.length > 0 && (
                  <button
                    onClick={() => {
                      clearAllSampleData()
                      persistCallLogs([])
                    }}
                    title="Clears sample data in Calls, Social, Deliverability and Campaign Analytics"
                    style={{
                      padding: '8px 12px',
                      background: 'transparent',
                      color: 'var(--arix-text-secondary)',
                      border: '1px solid var(--arix-border)',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 11,
                      fontWeight: 600
                    }}
                  >
                    Clear all sample data
                  </button>
                )}
              </div>
            </div>

            {callLogs.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <Phone size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No call logs yet. Log your first call to get started.</p>
              </div>
            )}

            {callLogs.map((call) => (
              <div
                key={call.id}
                style={{
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 12
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start'
                  }}
                >
                  <div>
                    <div
                      style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      {call.leadName}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      {call.phoneNumber} • {formatDuration(call.duration)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {call.sentiment && (
                      <span
                        style={{
                          fontSize: 9,
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: `${sentimentColor(call.sentiment)}20`,
                          color: sentimentColor(call.sentiment),
                          textTransform: 'capitalize'
                        }}
                      >
                        {call.sentiment}
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: 10,
                        padding: '2px 8px',
                        borderRadius: 4,
                        background:
                          call.status === 'completed'
                            ? 'rgba(34,197,94,0.15)'
                            : call.status === 'missed'
                              ? 'rgba(239,68,68,0.15)'
                              : 'rgba(245,158,11,0.15)',
                        color:
                          call.status === 'completed'
                            ? 'var(--arix-success)'
                            : call.status === 'missed'
                              ? 'var(--arix-danger)'
                              : 'var(--arix-warning)',
                        textTransform: 'capitalize'
                      }}
                    >
                      {call.status}
                    </span>
                  </div>
                </div>
                {call.transcription && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: 8,
                      background: 'rgba(255,255,255,0.02)',
                      borderRadius: 6,
                      fontSize: 10,
                      color: 'var(--arix-text-secondary)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 6
                    }}
                  >
                    <FileText size={10} style={{ marginTop: 2, flexShrink: 0 }} />
                    {call.transcription}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'scripts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
              <input
                value={scriptName}
                onChange={(e) => setScriptName(e.target.value)}
                placeholder="Script name"
                style={{
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <textarea
                value={scriptSteps}
                onChange={(e) => setScriptSteps(e.target.value)}
                placeholder="Script steps (one per line)..."
                rows={4}
                style={{
                  padding: 10,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
              <button
                onClick={addScript}
                style={{
                  padding: '8px 12px',
                  background: 'var(--arix-accent)',
                  color: 'var(--arix-on-accent)',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600
                }}
              >
                Add Script
              </button>
            </div>

            {scripts.length === 0 && (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <FileText size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                <p>No call scripts yet. Create scripts for your team.</p>
              </div>
            )}

            {scripts.map((script) => (
              <div
                key={script.id}
                style={{
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  padding: 12
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start'
                  }}
                >
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--arix-text-primary)'
                    }}
                  >
                    {script.name}
                  </div>
                  <button
                    onClick={() => deleteScript(script.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--arix-danger)',
                      cursor: 'pointer',
                      padding: 2
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div
                  style={{
                    marginTop: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  {script.steps.map((step, idx) => (
                    <div
                      key={idx}
                      style={{
                        fontSize: 10,
                        color: 'var(--arix-text-secondary)',
                        display: 'flex',
                        gap: 6,
                        alignItems: 'flex-start'
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: 'var(--arix-accent)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 9,
                          fontWeight: 700,
                          flexShrink: 0
                        }}
                      >
                        {idx + 1}
                      </span>
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
