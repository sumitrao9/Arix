import React, { useState, useRef, useCallback, useEffect } from 'react'
import { Zap, Play, Pause, Plus, Trash2, GitBranch, Mail, Clock, CheckSquare } from 'lucide-react'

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
    color: '#f59e0b',
    subtitle: 'New Lead Discovered'
  },
  {
    type: 'condition',
    label: 'Condition',
    icon: GitBranch,
    color: '#8b5cf6',
    subtitle: 'Score >= 70'
  },
  { type: 'action', label: 'Action', icon: CheckSquare, color: '#10b981', subtitle: 'Enrich Lead' },
  {
    type: 'email',
    label: 'Send Email',
    icon: Mail,
    color: '#3b82f6',
    subtitle: 'Outreach Template A'
  },
  { type: 'delay', label: 'Wait', icon: Clock, color: '#64748b', subtitle: 'Delay: 2 days' }
]

const INITIAL_NODES: WorkflowNode[] = [
  {
    id: 'n1',
    type: 'trigger',
    title: 'New Lead Discovered',
    subtitle: 'Source: Google Maps',
    position: { x: 60, y: 40 },
    color: '#f59e0b'
  },
  {
    id: 'n2',
    type: 'condition',
    title: 'High Score?',
    subtitle: 'Enrichment Score ≥ 70',
    position: { x: 60, y: 160 },
    color: '#8b5cf6'
  },
  {
    id: 'n3',
    type: 'email',
    title: 'Send Cold Email',
    subtitle: 'Template: Outreach v3',
    position: { x: 60, y: 280 },
    color: '#3b82f6'
  },
  {
    id: 'n4',
    type: 'delay',
    title: 'Wait 2 Days',
    subtitle: 'Smart delay buffer',
    position: { x: 60, y: 400 },
    color: '#64748b'
  },
  {
    id: 'n5',
    type: 'action',
    title: 'Mark Lead Active',
    subtitle: 'Update CRM status',
    position: { x: 60, y: 510 },
    color: '#10b981'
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
  const [showPalette, setShowPalette] = useState(false)
  const canvasRef = useRef<HTMLDivElement>(null)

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

  const toggleWorkflow = () => {
    const next = !workflowActive
    setWorkflowActive(next)
    if (next) {
      setLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] ▶ Workflow STARTED — listening for triggers`,
        `[${new Date().toLocaleTimeString()}] Monitoring: New Lead Discovered`
      ])
      setTimeout(() => {
        setLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] ⚡ Trigger fired: Lead "Apex Solutions" detected`,
          `[${new Date().toLocaleTimeString()}] ✓ Condition passed: Score 85 ≥ 70`,
          `[${new Date().toLocaleTimeString()}] 📧 Email queued: Outreach Template v3 → apex@apexsolutions.com`,
          `[${new Date().toLocaleTimeString()}] ⏱ Delay scheduled: 2 days`
        ])
      }, 1600)
    } else {
      setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ⏸ Workflow PAUSED`])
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
        background: 'linear-gradient(to bottom, #110e25 0%, #0d0a1b 100%)'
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
          <h2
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
          </h2>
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
              color: '#fff',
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
              background: workflowActive ? '#ef4444' : 'var(--arix-accent)',
              border: 'none',
              color: '#fff',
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
                  color: '#fff',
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
                    <circle r="4" fill="#6366f1">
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
                      color: '#fff',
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
                      color: '#ef4444',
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
                    border: '2px solid #0d0a1b'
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
                color: workflowActive ? '#22c55e' : 'var(--arix-text-secondary)',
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
              background: '#000',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 8,
              padding: 10,
              fontFamily: 'Consolas, monospace',
              fontSize: 10,
              color: '#34d399',
              display: 'flex',
              flexDirection: 'column',
              gap: 5
            }}
          >
            {logs.map((log, i) => (
              <div key={i}>{log}</div>
            ))}
          </div>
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
                marginBottom: 8
              }}
            >
              WORKFLOW STATS
            </div>
            {[
              { label: 'Nodes', value: nodes.length, color: '#fff' },
              { label: 'Connections', value: connections.length, color: '#a5b4fc' },
              { label: 'Runs Today', value: workflowActive ? 3 : 0, color: '#34d399' },
              { label: 'Leads Processed', value: workflowActive ? 14 : 0, color: '#f59e0b' }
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
    </div>
  )
}
