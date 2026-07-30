import React, { useState } from 'react'
import { Zap, Play, Pause, Plus, Trash, ArrowDown } from 'lucide-react'

interface WorkflowStep {
  id: string
  type: 'trigger' | 'condition' | 'action'
  title: string
  config: string
}

export const AutomationsPanel: React.FC = () => {
  const [workflowActive, setWorkflowActive] = useState(false)
  const [workflowLogs, setWorkflowLogs] = useState<string[]>([
    'Automation engine initialized.',
    'System standby. Awaiting triggers...'
  ])

  const [steps, setSteps] = useState<WorkflowStep[]>([
    {
      id: '1',
      type: 'trigger',
      title: 'Trigger: New Lead Discovered',
      config: 'Source: Google Maps scraper'
    },
    {
      id: '2',
      type: 'condition',
      title: 'Condition: High Opportunity Score',
      config: 'Enrichment Score >= 70'
    },
    {
      id: '3',
      type: 'action',
      title: 'Action: Queue Outbound Outreach',
      config: 'Send Cold Outreach Proposal template'
    }
  ])

  const handleToggleWorkflow = () => {
    const nextState = !workflowActive
    setWorkflowActive(nextState)
    if (nextState) {
      setWorkflowLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Workflow engine STARTED. Listening for scraper cycles...`,
        `[${new Date().toLocaleTimeString()}] Active triggers: New Lead Discovered`
      ])

      // Simulate workflow running in background
      setTimeout(() => {
        setWorkflowLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] Trigger activated: New lead "Apex Solutions" detected.`,
          `[${new Date().toLocaleTimeString()}] Evaluating condition: "Enrichment Score >= 70"... PASS (Score: 85)`,
          `[${new Date().toLocaleTimeString()}] Executing action: Queue Outbound Outreach... Enqueued job to background SMTP queue successfully.`
        ])
      }, 1500)
    } else {
      setWorkflowLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Workflow engine PAUSED.`
      ])
    }
  }

  const handleAddStep = (type: 'condition' | 'action') => {
    const id = `s-${Date.now()}`
    const newStep: WorkflowStep =
      type === 'condition'
        ? {
            id,
            type,
            title: 'Condition: Filter Lead Location',
            config: 'Address matches "United States"'
          }
        : { id, type, title: 'Action: Enrich Business Profile', config: 'Calculate rating score' }
    setSteps((prev) => [...prev, newStep])
  }

  const handleDeleteStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id))
  }

  return (
    <div
      style={{
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 16,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Workflow Automations</h2>
          <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            Design visual trigger-condition-action workflow sequences to run background jobs
            automatically
          </span>
        </div>

        <button
          onClick={handleToggleWorkflow}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 20px',
            background: workflowActive ? '#ef4444' : 'var(--arix-accent)',
            border: 'none',
            color: '#fff',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600
          }}
        >
          {workflowActive ? <Pause size={16} /> : <Play size={16} />}
          {workflowActive ? 'Pause Workflow Engine' : 'Activate Workflow Engine'}
        </button>
      </div>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1.4fr 1.6fr',
          gap: 16,
          minHeight: 0
        }}
      >
        {/* Left: Visual Steps Editor */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            background: 'var(--arix-bg-surface)',
            borderRadius: 12,
            border: '1px solid var(--arix-border)',
            padding: 20,
            overflowY: 'auto'
          }}
        >
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Outreach Sequence Designer</h3>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            {steps.map((step, idx) => (
              <React.Fragment key={step.id}>
                {/* Step Block */}
                <div
                  style={{
                    width: '100%',
                    background: 'var(--arix-bg-elevated)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 10,
                    padding: 14,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12
                  }}
                >
                  <div
                    style={{
                      padding: 8,
                      borderRadius: 6,
                      background:
                        step.type === 'trigger'
                          ? 'rgba(245,158,11,0.1)'
                          : step.type === 'condition'
                            ? 'rgba(59,130,246,0.1)'
                            : 'rgba(16,185,129,0.1)',
                      color:
                        step.type === 'trigger'
                          ? '#f59e0b'
                          : step.type === 'condition'
                            ? '#3b82f6'
                            : '#10b981',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <Zap size={18} />
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{step.title}</div>
                    <div
                      style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                    >
                      {step.config}
                    </div>
                  </div>

                  {step.type !== 'trigger' && (
                    <button
                      onClick={() => handleDeleteStep(step.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        padding: 4
                      }}
                    >
                      <Trash size={14} />
                    </button>
                  )}
                </div>

                {/* Arrow Connector */}
                {idx < steps.length - 1 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      color: 'var(--arix-text-secondary)',
                      margin: '4px 0'
                    }}
                  >
                    <ArrowDown size={16} />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12, justifyContent: 'center' }}>
            <button
              onClick={() => handleAddStep('condition')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 12px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid var(--arix-border)',
                color: 'var(--arix-text-primary)',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 12
              }}
            >
              <Plus size={12} /> Add Condition
            </button>
            <button
              onClick={() => handleAddStep('action')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 12px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid var(--arix-border)',
                color: 'var(--arix-text-primary)',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 12
              }}
            >
              <Plus size={12} /> Add Action
            </button>
          </div>
        </div>

        {/* Right: Execution Logs Console */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            background: '#09090b',
            borderRadius: 12,
            border: '1px solid var(--arix-border)',
            padding: 20,
            minHeight: 0
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#e4e4e7' }}>
              Automation Engine Console
            </h3>
            <span
              style={{
                fontSize: 10,
                padding: '2px 6px',
                borderRadius: 4,
                background: workflowActive ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.1)',
                color: workflowActive ? '#22c55e' : 'var(--arix-text-secondary)',
                fontWeight: 600
              }}
            >
              {workflowActive ? 'ACTIVE' : 'PAUSED'}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontFamily: 'Consolas, monospace',
              fontSize: 11,
              color: '#34d399',
              background: '#000',
              padding: 12,
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.05)'
            }}
          >
            {workflowLogs.map((log, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8 }}>
                <span style={{ color: 'var(--arix-text-secondary)' }}>[{idx + 1}]</span>
                <span>{log}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
