import React, { useState, useEffect, useRef } from 'react'

interface MetricPoint {
  time: number
  value: number
}

export const PerformanceDashboard: React.FC = () => {
  const [cpuHistory, setCpuHistory] = useState<MetricPoint[]>(
    Array(30)
      .fill(0)
      .map((_, i) => ({ time: Date.now() - (30 - i) * 1000, value: 0 }))
  )
  const [memHistory, setMemHistory] = useState<MetricPoint[]>(
    Array(30)
      .fill(0)
      .map((_, i) => ({ time: Date.now() - (30 - i) * 1000, value: 0 }))
  )
  const [cpu, setCpu] = useState(0)
  const [mem, setMem] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const interval = setInterval(() => {
      const newCpu = Math.random() * 30 + 10
      const newMem = Math.random() * 20 + 40
      setCpu(newCpu)
      setMem(newMem)
      setCpuHistory((h) => [...h.slice(1), { time: Date.now(), value: newCpu }])
      setMemHistory((h) => [...h.slice(1), { time: Date.now(), value: newMem }])
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = canvas.offsetWidth
    canvas.height = 80
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const drawLine = (data: MetricPoint[], color: string) => {
      ctx.beginPath()
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      data.forEach((point, i) => {
        const x = (i / (data.length - 1)) * canvas.width
        const y = canvas.height - (point.value / 100) * canvas.height
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
    }

    drawLine(cpuHistory, 'var(--arix-accent)')
    drawLine(memHistory, 'var(--arix-text-secondary)')
  }, [cpuHistory, memHistory])

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        Performance
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
        <div className="arix-card" style={{ padding: 12 }}>
          <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginBottom: 4 }}>
            CPU
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--arix-accent)' }}>
            {cpu.toFixed(1)}%
          </div>
          <canvas ref={canvasRef} style={{ width: '100%', height: 80, marginTop: 8 }} />
        </div>
        <div className="arix-card" style={{ padding: 12 }}>
          <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginBottom: 4 }}>
            Memory
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--arix-text-secondary)' }}>
            {mem.toFixed(1)}%
          </div>
          <canvas ref={canvasRef} style={{ width: '100%', height: 80, marginTop: 8 }} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {
          /* eslint-disable no-restricted-syntax -- fixed set of decorative per-stat badge hues
             (not status/semantic indicators), needs several distinct non-accent colors at once */
          [
            { label: 'Network', value: '↓ 2.4 MB/s', color: '#10b981' },
            { label: 'Storage', value: '45% used', color: '#f59e0b' },
            { label: 'Threads', value: '12 active', color: '#3b82f6' },
            { label: 'Uptime', value: '2h 14m', color: '#ec4899' }
          ]
            /* eslint-enable no-restricted-syntax */
            .map((m) => (
              <div key={m.label} className="arix-card" style={{ padding: 10, textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 2 }}>
                  {m.label}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: m.color }}>{m.value}</div>
              </div>
            ))
        }
      </div>
    </div>
  )
}
