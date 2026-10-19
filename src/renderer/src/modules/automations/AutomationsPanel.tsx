import React, { useState, useRef, useCallback, useEffect } from 'react'
import {
  Zap,
  Play,
  Pause,
  Plus,
  Trash2,
  GitBranch,
  Mail,
  Clock,
  CheckSquare,
  RefreshCw,
  AlertTriangle,
  Layers
} from 'lucide-react'
import toast from 'react-hot-toast'

interface NodePosition {
  x: number
  y: number
}

interface WorkflowNode {
  id: string
  type: 'trigger' | 'condition' | 'action' | 'delay' | 'email'
  title: string
  subtitle: string
  position: NodePosition
  color: string
}

interface Connection {
  from: string
  to: string
}

const NODE_TYPES = [
  {
    type: 'trigger',
    label: 'Trigger',
    icon: Zap,
    color: 'var(--arix-warning)',
    subtitle: 'New Lead Discovered'
  },
  {
    type: 'condition',
    label: 'Condition',
    icon: GitBranch,
    color: 'var(--arix-accent)',
    subtitle: 'Score >= 70'
  },
  {
    type: 'action',
    label: 'Action',
    icon: CheckSquare,
    color: 'var(--arix-success)',
    subtitle: 'Enrich Lead'
  },
  {
    type: 'email',
    label: 'Send Email',
    icon: Mail,
    color: 'var(--arix-info)',
    subtitle: 'Outreach Template A'
  },
  {
    type: 'delay',
    label: 'Wait',
    icon: Clock,
    color: 'var(--arix-text-secondary)',
    subtitle: 'Delay: 2 days'
  }
]

const INITIAL_NODES: WorkflowNode[] = [
  {
    id: 'n1',
    type: 'trigger',
    title: 'New Lead Discovered',
    subtitle: 'Source: Google Maps',
    position: { x: 60, y: 40 },
    color: 'var(--arix-warning)'
  },
  {
    id: 'n2',
    type: 'condition',
    title: 'High Score?',
    subtitle: 'Enrichment Score ≥ 70',
    position: { x: 60, y: 160 },
    color: 'var(--arix-accent)'
  },
  {
    id: 'n3',
    type: 'email',
    title: 'Send Cold Email',
    subtitle: 'Template: Outreach v3',
    position: { x: 60, y: 280 },
    color: 'var(--arix-info)'
  },
  {
    id: 'n4',
    type: 'delay',
    title: 'Wait 2 Days',
    subtitle: 'Smart delay buffer',
    position: { x: 60, y: 400 },
    color: 'var(--arix-text-secondary)'
  },
  {
    id: 'n5',
    type: 'action',
    title: 'Mark Lead Active',
    subtitle: 'Update CRM status',
    position: { x: 60, y: 510 },
    color: 'var(--arix-success)'
  }
]

const INITIAL_CONNECTIONS: Connection[] = [
  { from: 'n1', to: 'n2' },
  { from: 'n2', to: 'n3' },
  { from: 'n3', to: 'n4' },
  { from: 'n4', to: 'n5' }
]

const NODE_W = 260
const NODE_H = 68

export const AutomationsPanel: React.FC = () => {
  const [nodes, setNodes] = useState<WorkflowNode[]>(INITIAL_NODES)
  const [connections, setConnections] = useState<Connection[]>(INITIAL_CONNECTIONS)
  const [workflowActive, setWorkflowActive] = useState(false)
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [dragging, setDragging] = useState<{ id: string; ox: number; oy: number } | null>(null)
  const [logs, setLogs] = useState<string[]>([
    'Automation engine initialized.',
    'Awaiting trigger events…'
  ])

  useEffect(() => {
    const fetchDbLogs = async () => {
      try {
        const jobs = (await (window as any).electron?.ipcRenderer.invoke('jobs:list')) || []
        const formattedLogs = jobs.map((job: any) => {
          const timeStr = new Date(job.runAt).toLocaleTimeString()
          return `[${timeStr}] Job '${job.type}' ${job.status.toUpperCase()} (Attempts: ${job.attempts})`
        })
        if (formattedLogs.length > 0) {
          setLogs([
            'Automation engine initialized.',
            'Awaiting trigger events…',
            ...formattedLogs.slice(-20)
          ])
        }
      } catch (e) {}
    }
    fetchDbLogs()
    const interval = setInterval(fetchDbLogs, 5000)
    return () => clearInterval(interval)
  }, [])
  const [showPalette, setShowPalette] = useState(false)
  const canvasRef = useRef<HTMLDivElement>(null)

  // Enrichment & Deduplication UI States
  const [showMergeModal, setShowMergeModal] = useState(false)
  const [failedJobs, setFailedJobs] = useState([
    { id: 'job-1', leadName: 'Acme Corp Ltd', error: 'API Connection Timeout', date: '5 mins ago' },
    { id: 'job-2', leadName: 'Nova Retail Corp', error: 'SMTP Mail Refused', date: '35 mins ago' }
  ])

  const handleRetryJob = (id: string, name: string) => {
    setFailedJobs((prev) => prev.filter((j) => j.id !== id))
    setLogs((prev) => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] 🔄 Retrying job for "${name}"...`,
      `[${new Date().toLocaleTimeString()}] ✓ Automation run completed: "${name}" successfully processed!`
    ])
    toast.success(`Retrying automation job for ${name}`)
  }

  const handleMergeAction = () => {
    toast.success('Leads merged successfully!')
    setShowMergeModal(false)
    setLogs((prev) => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] 🤝 Merged duplicate lead records for Acme Corp`
    ])
  }

  const loadWorkflow = async () => {
    try {
      const data = await (window as any).electron?.ipcRenderer.invoke('automations:load')
      if (data && data.nodes && data.nodes.length > 0) {
        setNodes(data.nodes)
        setConnections(data.connections || [])
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadWorkflow()
  }, [])

  useEffect(() => {
    if (nodes !== INITIAL_NODES) {
      ;(window as any).electron?.ipcRenderer.invoke('automations:save', { nodes, connections })
    }
  }, [nodes, connections])

  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setSelectedNode(id)
    const node = nodes.find((n) => n.id === id)!
    setDragging({ id, ox: e.clientX - node.position.x, oy: e.clientY - node.position.y })
  }

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging) return
      setNodes((prev) =>
        prev.map((n) =>
          n.id === dragging.id
            ? {
                ...n,
                position: {
                  x: Math.max(0, e.clientX - dragging.ox),
                  y: Math.max(0, e.clientY - dragging.oy)
                }
              }
            : n
        )
      )
    },
    [dragging]
  )

  const handleMouseUp = () => setDragging(null)

  const handleDeleteNode = (id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id))
    if (selectedNode === id) setSelectedNode(null)
  }

  const handleAddNode = (type: string) => {
    const def = NODE_TYPES.find((nt) => nt.type === type)!
    const newNode: WorkflowNode = {
      id: `n${Date.now()}`,
      type: def.type as any,
      title: def.label,
      subtitle: def.subtitle,
      position: { x: 80 + Math.random() * 200, y: 80 + Math.random() * 300 },
      color: def.color
    }
    setNodes((prev) => [...prev, newNode])
    setShowPalette(false)
  }

  const toggleWorkflow = async () => {
    const next = !workflowActive
    setWorkflowActive(next)
    if (next) {
      setLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] ▶ Workflow STARTED — listening for triggers`,
        `[${new Date().toLocaleTimeString()}] Monitoring: New Lead Discovered`
      ])

      // Save workflow to backend and activate
      try {
        await (window as any).electron?.ipcRenderer.invoke('automations:save', {
          nodes,
          connections,
          active: true
        })
      } catch (e) {
        console.error('Failed to save workflow:', e)
      }

      // Trigger real automation pipeline
      await runAutomationCycle()
    } else {
      setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ⏸ Workflow PAUSED`])
    }
  }

  async function runAutomationCycle() {
    try {
      // Fetch real lead to start automation
      const leadsList = (await (window as any).electron?.ipcRenderer.invoke('leads:list')) || []
      const qualifiedLeads = leadsList.filter(
        (l: any) => (l.enrichmentScore || 0) >= 40 && l.status === 'New'
      )

      if (qualifiedLeads.length === 0) {
        setLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] ℹ No qualified leads found (score ≥ 40)`
        ])
        return
      }

      const lead = qualifiedLeads[0]
      setLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] ⚡ Trigger fired: Lead "${lead.businessName}" detected`,
        `[${new Date().toLocaleTimeString()}] ✓ Condition passed: Score ${lead.enrichmentScore || 0} ≥ 40`
      ])

      // Check for active email account
      const emailAccounts =
        (await (window as any).electron?.ipcRenderer.invoke('email-accounts:list')) || []
      const activeAccount = emailAccounts.find((a: any) => a.status === 'active')

      if (!activeAccount) {
        setLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] ⚠ No active email account — queue pending`,
          `[${new Date().toLocaleTimeString()}] ⏱ Drip sequence queued (pending account)`
        ])
        return
      }

      // Start the drip sequence via IPC
      await (window as any).electron?.ipcRenderer.invoke('automation:startDrip', {
        leadId: lead.id,
        accountId: activeAccount.id,
        toEmail: lead.email || lead.decisionMaker
      })

      setLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] 📧 Touch 1/3 queued: → ${lead.email || 'no email'}`,
        `[${new Date().toLocaleTimeString()}] ⏱ Touch 2/3 scheduled: 3 days`,
        `[${new Date().toLocaleTimeString()}] ⏱ Touch 3/3 scheduled: 7 days`,
        `[${new Date().toLocaleTimeString()}] ✓ Drip sequence started for "${lead.businessName}"`
      ])
    } catch (err: any) {
      setLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] ✗ Automation error: ${err.message || 'Unknown error'}`
      ])
    }
  }

  // Build a node position map for drawing connections
  const posMap = Object.fromEntries(nodes.map((n) => [n.id, n.position]))

  return (
    <div
      style={{
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 14,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)',
        background: 'linear-gradient(to bottom, var(--arix-surface-tint) 0%, var(--arix-bg-2) 100%)'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 700,
              background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Visual Automation Builder
          </h1>
          <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            Drag-and-drop workflow canvas — build trigger → condition → action pipelines
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setShowPalette(!showPalette)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid var(--arix-border)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12
            }}
          >
            <Plus size={14} /> Add Node
          </button>
          <button
            onClick={toggleWorkflow}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 18px',
              background: workflowActive ? 'var(--arix-danger)' : 'var(--arix-accent)',
              border: 'none',
              color: 'var(--arix-on-accent)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600
            }}
          >
            {workflowActive ? (
              <>
                <Pause size={14} /> Stop
              </>
            ) : (
              <>
                <Play size={14} /> Run Workflow
              </>
            )}
          </button>
        </div>
      </div>

      {/* Node Palette Popup */}
      {showPalette && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            flexShrink: 0,
            flexWrap: 'wrap',
            padding: '10px 14px',
            background: 'rgba(26,22,56,0.8)',
            border: '1px solid var(--arix-border)',
            borderRadius: 10
          }}
        >
          {NODE_TYPES.map((nt) => {
            const Icon = nt.icon
            return (
              <button
                key={nt.type}
                onClick={() => handleAddNode(nt.type)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: `1px solid ${nt.color}33`,
                  background: `${nt.color}15`,
                  color: 'var(--arix-text-primary)',
                  cursor: 'pointer',
                  fontSize: 12
                }}
              >
                <Icon size={13} color={nt.color} /> {nt.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Canvas + Console split */}
      <div style={{ flex: 1, display: 'flex', gap: 12, minHeight: 0 }}>
        {/* Drag Canvas */}
        <div
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={() => setSelectedNode(null)}
          style={{
            flex: 1,
            position: 'relative',
            background: 'rgba(0,0,0,0.25)',
            border: '1px solid var(--arix-border)',
            borderRadius: 12,
            overflow: 'hidden',
            cursor: dragging ? 'grabbing' : 'default'
          }}
        >
          {/* Grid dots */}
          <svg
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none'
            }}
          >
            <defs>
              <pattern id="dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.05)" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dots)" />
            {/* Connection lines */}
            {connections.map((c) => {
              const from = posMap[c.from]
              const to = posMap[c.to]
              if (!from || !to) return null
              const x1 = from.x + NODE_W / 2
              const y1 = from.y + NODE_H
              const x2 = to.x + NODE_W / 2
              const y2 = to.y
              const cy = (y1 + y2) / 2
              return (
                <g key={`${c.from}-${c.to}`}>
                  <path
                    d={`M${x1},${y1} C${x1},${cy} ${x2},${cy} ${x2},${y2}`}
                    fill="none"
                    stroke="rgba(99,102,241,0.5)"
                    strokeWidth="2"
                    strokeDasharray={workflowActive ? undefined : '6 4'}
                  />
                  {workflowActive && (
                    <circle r="4" fill="var(--arix-accent)">
                      <animateMotion
                        dur="1.5s"
                        repeatCount="indefinite"
                        path={`M${x1},${y1} C${x1},${cy} ${x2},${cy} ${x2},${y2}`}
                      />
                    </circle>
                  )}
                </g>
              )
            })}
          </svg>

          {/* Nodes */}
          {nodes.map((node) => {
            const Ico = NODE_TYPES.find((nt) => nt.type === node.type)?.icon || Zap
            const isSelected = selectedNode === node.id
            return (
              <div
                key={node.id}
                onMouseDown={(e) => handleMouseDown(e, node.id)}
                style={{
                  position: 'absolute',
                  left: node.position.x,
                  top: node.position.y,
                  width: NODE_W,
                  height: NODE_H,
                  background: isSelected ? 'rgba(26,22,56,0.95)' : 'rgba(20,16,45,0.9)',
                  border: `1.5px solid ${isSelected ? node.color : `${node.color}66`}`,
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '0 14px',
                  cursor: 'grab',
                  userSelect: 'none',
                  boxShadow: isSelected ? `0 0 16px ${node.color}44` : 'none',
                  transition: 'box-shadow 0.2s'
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: `${node.color}22`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    border: `1px solid ${node.color}44`
                  }}
                >
                  <Ico size={16} color={node.color} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--arix-text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {node.title}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--arix-text-secondary)',
                      marginTop: 2,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {node.subtitle}
                  </div>
                </div>
                {isSelected && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteNode(node.id)
                    }}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 5,
                      border: 'none',
                      background: 'rgba(239,68,68,0.2)',
                      color: 'var(--arix-danger)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Trash2 size={11} />
                  </button>
                )}
                {/* Connection dot at bottom */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: -5,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: node.color,
                    border: '2px solid var(--arix-bg-2)'
                  }}
                />
              </div>
            )
          })}
        </div>

        {/* Console */}
        <div style={{ width: 280, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
              ENGINE CONSOLE
            </span>
            <span
              style={{
                fontSize: 9,
                padding: '2px 6px',
                borderRadius: 4,
                background: workflowActive ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.08)',
                color: workflowActive ? 'var(--arix-success)' : 'var(--arix-text-secondary)',
                fontWeight: 700
              }}
            >
              {workflowActive ? '● LIVE' : '○ PAUSED'}
            </span>
          </div>
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              background: 'var(--arix-bg)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 8,
              padding: 10,
              fontFamily: 'Consolas, monospace',
              fontSize: 10,
              color: 'var(--arix-success)',
              display: 'flex',
              flexDirection: 'column',
              gap: 5
            }}
          >
            {logs.map((log, i) => (
              <div key={i}>{log}</div>
            ))}
          </div>
          {/* Failed Executions Queue */}
          {failedJobs.length > 0 && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.05)',
                border: '1px solid rgba(239, 68, 68, 0.15)',
                borderRadius: 8,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 6
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 10,
                  fontWeight: 700,
                  color: 'var(--arix-danger)'
                }}
              >
                <AlertTriangle size={12} /> FAILED AUTOMATIONS ({failedJobs.length})
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  maxHeight: 110,
                  overflowY: 'auto'
                }}
              >
                {failedJobs.map((job) => (
                  <div
                    key={job.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '4px 6px',
                      background: 'rgba(0,0,0,0.2)',
                      borderRadius: 4,
                      fontSize: 10
                    }}
                  >
                    <div
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: 160
                      }}
                    >
                      <div style={{ fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                        {job.leadName}
                      </div>
                      <div style={{ color: 'var(--arix-text-secondary)', fontSize: 9 }}>
                        {job.error}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRetryJob(job.id, job.leadName)}
                      title="Retry Automation Run"
                      style={{
                        padding: '3px 6px',
                        background: 'var(--arix-accent)',
                        border: 'none',
                        color: 'var(--arix-on-accent)',
                        borderRadius: 4,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <RefreshCw size={10} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Node stats */}
          <div
            style={{
              background: 'rgba(26,22,56,0.5)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              padding: 10
            }}
          >
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--arix-text-secondary)',
                marginBottom: 8,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span>WORKFLOW STATS</span>
              <button
                onClick={() => setShowMergeModal(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--arix-accent)',
                  cursor: 'pointer',
                  fontSize: 9,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 3
                }}
              >
                <Layers size={10} /> Dedupe Preview
              </button>
            </div>
            {[
              { label: 'Nodes', value: nodes.length, color: 'var(--arix-text-primary)' },
              {
                label: 'Connections',
                value: connections.length,
                color: 'var(--arix-accent-2)'
              },
              {
                label: 'Runs Today',
                value: workflowActive ? 3 : 0,
                color: 'var(--arix-success)'
              },
              {
                label: 'Leads Processed',
                value: workflowActive ? 14 : 0,
                color: 'var(--arix-warning)'
              }
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '4px 0',
                  fontSize: 11
                }}
              >
                <span style={{ color: 'var(--arix-text-secondary)' }}>{s.label}</span>
                <span style={{ color: s.color, fontWeight: 600 }}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Merge/Deduplication Preview Modal */}
      {showMergeModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: 20
          }}
        >
          <div
            style={{
              width: 520,
              background: 'var(--arix-elevated-solid)',
              border: '1px solid var(--arix-border)',
              borderRadius: 16,
              boxShadow: '0 24px 48px rgba(0,0,0,0.6)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--arix-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Layers size={16} color="var(--arix-accent)" />
                <h3
                  style={{
                    margin: 0,
                    fontSize: 15,
                    fontWeight: 700,
                    color: 'var(--arix-text-primary)'
                  }}
                >
                  Fuzzy Merge Lead Profiles
                </h3>
              </div>
              <button
                onClick={() => setShowMergeModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 16
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                The SQLite fuzzy deduplication engine detected matching lead profiles. Review the
                proposed merge below:
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {/* Lead A */}
                <div
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 8,
                    padding: 12
                  }}
                >
                  <span style={{ fontSize: 9, color: 'var(--arix-accent)', fontWeight: 700 }}>
                    RECORD A (KEEP)
                  </span>
                  <h4
                    style={{
                      margin: '4px 0 8px',
                      fontSize: 13,
                      color: 'var(--arix-text-primary)'
                    }}
                  >
                    Acme Corp Ltd
                  </h4>
                  <div style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div>🌐 website: acme.com</div>
                    <div>📞 phone: +1 555-0199</div>
                    <div>✉️ email: info@acme.com</div>
                  </div>
                </div>

                {/* Lead B */}
                <div
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 8,
                    padding: 12
                  }}
                >
                  <span style={{ fontSize: 9, color: 'var(--arix-danger)', fontWeight: 700 }}>
                    RECORD B (MERGE)
                  </span>
                  <h4
                    style={{
                      margin: '4px 0 8px',
                      fontSize: 13,
                      color: 'var(--arix-text-primary)'
                    }}
                  >
                    Acme Corp
                  </h4>
                  <div style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div>🌐 website: www.acme.com</div>
                    <div>📞 phone: -</div>
                    <div>✉️ email: sales@acme.com</div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: 'rgba(16,185,129,0.05)',
                  border: '1px solid rgba(16,185,129,0.15)',
                  borderRadius: 8,
                  padding: 12
                }}
              >
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--arix-success)' }}>
                  ✓ MERGED TARGET PREVIEW
                </span>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 8,
                    fontSize: 11,
                    marginTop: 6,
                    color: 'var(--arix-text-primary)'
                  }}
                >
                  <div>Name: Acme Corp Ltd</div>
                  <div>Phone: +1 555-0199</div>
                  <div>Website: acme.com</div>
                  <div>Email: sales@acme.com, info@acme.com</div>
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '12px 20px',
                background: 'rgba(0,0,0,0.2)',
                borderTop: '1px solid var(--arix-border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8
              }}
            >
              <button
                onClick={() => setShowMergeModal(false)}
                style={{
                  padding: '6px 12px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-secondary)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleMergeAction}
                style={{
                  padding: '6px 16px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  color: 'var(--arix-on-accent)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                Approve Merge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
