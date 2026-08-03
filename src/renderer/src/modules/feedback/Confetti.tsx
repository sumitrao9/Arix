import React, { useEffect, useRef } from 'react'

interface ConfettiPiece {
  x: number
  y: number
  w: number
  h: number
  color: string
  rotation: number
  rotationSpeed: number
  vx: number
  vy: number
  opacity: number
  shape: 'rect' | 'circle'
}

interface ConfettiProps {
  active?: boolean
  count?: number
  colors?: string[]
  duration?: number
  onComplete?: () => void
}

export const Confetti: React.FC<ConfettiProps> = ({
  active = false,
  count = 80,
  colors = ['#0a84ff', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#ec4899'],
  duration = 4000,
  onComplete
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const piecesRef = useRef<ConfettiPiece[]>([])
  const animRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)

  useEffect(() => {
    if (!active) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    piecesRef.current = Array.from({ length: count }, () => {
      const shape = Math.random() > 0.5 ? 'rect' : 'circle'
      return {
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 200,
        w: shape === 'rect' ? 4 + Math.random() * 6 : 3 + Math.random() * 4,
        h: shape === 'rect' ? 4 + Math.random() * 6 : 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 4,
        opacity: 0.6 + Math.random() * 0.4,
        shape
      }
    })

    startTimeRef.current = Date.now()

    const animate = () => {
      const elapsed = Date.now() - startTimeRef.current
      const t = elapsed / duration

      if (t >= 1) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        piecesRef.current = []
        onComplete?.()
        return
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (const p of piecesRef.current) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.08
        p.rotation += p.rotationSpeed
        p.opacity = Math.max(0, 1 - t * 1.2)

        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate((p.rotation * Math.PI) / 180)
        ctx.globalAlpha = p.opacity
        ctx.fillStyle = p.color

        if (p.shape === 'rect') {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, Math.max(0.5, p.w / 2), 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.restore()
      }

      animRef.current = requestAnimationFrame(animate)
    }

    animRef.current = requestAnimationFrame(animate)

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [active, count, colors, duration, onComplete])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        pointerEvents: 'none'
      }}
    />
  )
}
