import React, { useEffect, useState } from 'react'

export const GXControl: React.FC = () => {
  const [cpuLimit, setCpuLimit] = useState(
    () => Number(localStorage.getItem('gx-cpu-limit')) || 75
  )
  const [ramLimit, setRamLimit] = useState(
    () => Number(localStorage.getItem('gx-ram-limit')) || 4
  )
  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem('gx-sound-enabled') === 'true'
  )

  const playClick = () => {
    if (!soundEnabled) return
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(180, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.06)
      gain.gain.setValueAtTime(0.12, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.06)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.06)
    } catch {}
  }

  useEffect(() => {
    localStorage.setItem('gx-cpu-limit', String(cpuLimit))
  }, [cpuLimit])

  useEffect(() => {
    localStorage.setItem('gx-ram-limit', String(ramLimit))
  }, [ramLimit])

  useEffect(() => {
    localStorage.setItem('gx-sound-enabled', String(soundEnabled))
  }, [soundEnabled])

  useEffect(() => {
    if (!soundEnabled) return
    const handleGlobalClick = () => playClick()
    document.addEventListener('click', handleGlobalClick)
    return () => document.removeEventListener('click', handleGlobalClick)
  }, [soundEnabled])

  return (
    <div
      style={{
        background: 'rgba(255, 0, 60, 0.03)',
        borderRadius: 'var(--arix-radius)',
        padding: 16,
        border: '1px solid rgba(255, 0, 60, 0.25)',
        boxShadow: '0 0 15px rgba(255,0,60,0.05)'
      }}
    >
      <h4
        style={{
          margin: '0 0 12px 0',
          fontSize: 12,
          color: '#ff003c',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontWeight: 700,
          letterSpacing: '0.05em'
        }}
      >
        <span>⚡ GX SYSTEM CONTROL</span>
        <span
          style={{
            fontSize: 9,
            padding: '2px 6px',
            background: 'rgba(255,0,60,0.15)',
            borderRadius: 4
          }}
        >
          ACTIVE
        </span>
      </h4>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              marginBottom: 4
            }}
          >
            <span style={{ color: 'var(--arix-text-secondary)' }}>CPU Limiter</span>
            <span style={{ color: '#ff003c', fontWeight: 'bold' }}>{cpuLimit}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={cpuLimit}
            onChange={(e) => setCpuLimit(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#ff003c' }}
          />
        </div>

        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              marginBottom: 4
            }}
          >
            <span style={{ color: 'var(--arix-text-secondary)' }}>RAM Limiter</span>
            <span style={{ color: '#ff003c', fontWeight: 'bold' }}>{ramLimit} GB</span>
          </div>
          <input
            type="range"
            min={1}
            max={16}
            step={1}
            value={ramLimit}
            onChange={(e) => setRamLimit(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#ff003c' }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255,255,255,0.05)',
            paddingTop: 10
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: 'var(--arix-text-primary)' }}>
              Mechanical Typing Audio
            </div>
            <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
              Nostalgic GX mechanical switch clicks
            </div>
          </div>
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            style={{
              padding: '4px 10px',
              background: soundEnabled ? '#ff003c' : 'rgba(255,255,255,0.05)',
              border: 'none',
              borderRadius: 6,
              color: '#fff',
              fontSize: 10,
              fontWeight: 'bold',
              cursor: 'pointer',
              boxShadow: soundEnabled ? '0 0 8px rgba(255,0,60,0.4)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            {soundEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  )
}
