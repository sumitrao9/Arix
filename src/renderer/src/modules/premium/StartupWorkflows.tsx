import React, { useState } from 'react'

interface WorkflowStep {
  id: string
  label: string
  type: 'trigger' | 'action' | 'condition'
  config?: Record<string, string>
}

interface StartupWorkflow {
  id: string
  name: string
  enabled: boolean
  steps: WorkflowStep[]
}

interface StartupWorkflowsProps {
  workflows: StartupWorkflow[]
  onToggle: (id: string) => void
  onSave: (workflow: StartupWorkflow) => void
}

export const StartupWorkflows: React.FC<StartupWorkflowsProps> = ({
  workflows,
  onToggle,
  onSave
}) => {
  const [editing, setEditing] = useState<string | null>(null)

  return (
    <div className="arix-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            Startup Workflows
          </div>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
            Configure custom startup actions
          </div>
        </div>
        <span className="arix-badge arix-badge-primary">config</span>
      </div>
      <div style={{ maxHeight: 320, overflowY: 'auto' }}>
        {workflows.map((wf) => (
          <div key={wf.id} style={{ borderBottom: '1px solid var(--arix-border)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 14px',
                cursor: 'pointer'
              }}
              onClick={() => setEditing(editing === wf.id ? null : wf.id)}
            >
              <div
                onClick={(e) => {
                  e.stopPropagation()
                  onToggle(wf.id)
                }}
                style={{
                  width: 32,
                  height: 18,
                  borderRadius: 9,
                  background: wf.enabled ? 'var(--arix-accent)' : 'var(--arix-border)',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'background 0.2s ease'
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 2,
                    left: wf.enabled ? 16 : 2,
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    background: '#fff',
                    transition: 'left 0.2s ease'
                  }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                  {wf.name}
                </div>
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                  {wf.steps.length} steps · {wf.enabled ? 'active' : 'disabled'}
                </div>
              </div>
              <span
                className={`arix-badge ${wf.enabled ? 'arix-badge-success' : 'arix-badge-neutral'}`}
              >
                {wf.enabled ? 'on' : 'off'}
              </span>
            </div>
            {editing === wf.id && (
              <div style={{ padding: '8px 14px 12px', background: 'var(--arix-bg-hover)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {wf.steps.map((step) => (
                    <div
                      key={step.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 8px',
                        background: 'var(--arix-bg)',
                        borderRadius: 5,
                        border: '1px solid var(--arix-border)'
                      }}
                    >
                      <span
                        style={{
                          fontSize: 10,
                          color: 'var(--arix-text-secondary)',
                          textTransform: 'uppercase',
                          fontWeight: 600,
                          minWidth: 50
                        }}
                      >
                        {step.type}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--arix-text-primary)' }}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  className="arix-btn arix-btn-primary arix-btn-sm"
                  style={{ marginTop: 8, width: '100%' }}
                  onClick={() => onSave(wf)}
                >
                  Save Workflow
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
