import { useEffect, useState, useRef, useCallback } from 'react'
import { useSpatialPointer } from '../lib/useSpatialPointer'

const STATUS_SEQUENCE = [
  { label: 'Initialising node topology resolver' },
  { label: 'Mounting 3D schematic environment'  },
  { label: 'Calibrating connector-line engine'  },
  { label: 'Binding scroll to camera path'        },
  { label: 'Schematic ready — launch environment' },
]

const TAGLINE = 'Turn your workflow into a story people scroll through.'

export default function Loader({ onDone }: { onDone: () => void }) {
  // Pop up immediately: phase starts at 1 right away
  const [barW, setBarW] = useState(0)
  const [statusIdx, setStatusIdx] = useState(0)
  const [doneLines, setDoneLines] = useState<boolean[]>(STATUS_SEQUENCE.map((_, i) => i === 0))
  const [tagTyped, setTagTyped] = useState('')
  const [exiting, setExiting] = useState(false)
  const [fps, setFps] = useState(120)

  const { rotateX, rotateY, px, py } = useSpatialPointer(0.12)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDoneRef = useRef(false)

  // Skip handler — clicking or pressing any key immediately transitions into the site
  const handleComplete = useCallback(() => {
    if (isDoneRef.current) return
    isDoneRef.current = true
    setExiting(true)
    setTimeout(() => {
      onDone()
    }, 600)
  }, [onDone])

  // Keyboard shortcut (Escape, Space, Enter) to skip
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'Enter', 'Escape'].includes(e.code)) {
        handleComplete()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleComplete])

  // Typewriter effect starts instantly on mount
  useEffect(() => {
    let i = 0
    const id = setInterval(() => {
      i++
      setTagTyped(TAGLINE.slice(0, i))
      if (i >= TAGLINE.length) clearInterval(id)
    }, 18)
    return () => clearInterval(id)
  }, [])

  // Fast, rhythmic status progression
  useEffect(() => {
    let current = 0
    const interval = setInterval(() => {
      current++
      if (current < STATUS_SEQUENCE.length) {
        setStatusIdx(current)
        setDoneLines((prev) => {
          const next = [...prev]
          next[current] = true
          return next
        })
      } else {
        clearInterval(interval)
      }
    }, 220)
    return () => clearInterval(interval)
  }, [])

  // Smooth, snappy progress bar animation (reaches 100% in ~1.7s)
  useEffect(() => {
    let frame: number
    let start: number | null = null
    const duration = 1650

    const tick = (now: number) => {
      if (!start) start = now
      const elapsed = now - start
      const pct = Math.min(1, elapsed / duration)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - pct, 3)
      setBarW(eased * 100)

      if (pct < 1) {
        frame = requestAnimationFrame(tick)
      } else {
        // Auto exit once progress completes
        const exitTimer = setTimeout(() => {
          handleComplete()
        }, 220)
        return () => clearTimeout(exitTimer)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [handleComplete])

  // FPS ticker for high-tech HUD realism
  useEffect(() => {
    const timer = setInterval(() => {
      setFps(Math.floor(118 + Math.random() * 4))
    }, 800)
    return () => clearInterval(timer)
  }, [])

  // Interactive Background Particle & Constellation Canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number
    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const handleResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', handleResize)

    // Node particle definition
    interface Node {
      x: number
      y: number
      vx: number
      vy: number
      radius: number
      baseColor: string
      glowColor: string
      pulseSpeed: number
      pulsePhase: number
    }

    interface Packet {
      fromIdx: number
      toIdx: number
      progress: number
      speed: number
    }

    const NODE_COUNT = Math.min(48, Math.floor((width * height) / 22000))
    const nodes: Node[] = []
    const colors = [
      { base: '#A67C3D', glow: 'rgba(166, 124, 61, 0.6)' },   // Brass
      { base: '#4CB8C4', glow: 'rgba(76, 184, 196, 0.6)' },   // Cyan
      { base: '#C9D6E3', glow: 'rgba(201, 214, 227, 0.4)' },  // Chalk
    ]

    for (let i = 0; i < NODE_COUNT; i++) {
      const c = colors[i % colors.length]
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        radius: 1.2 + Math.random() * 2,
        baseColor: c.base,
        glowColor: c.glow,
        pulseSpeed: 0.02 + Math.random() * 0.03,
        pulsePhase: Math.random() * Math.PI * 2,
      })
    }

    // Traveling light data packets
    const packets: Packet[] = []
    for (let i = 0; i < 8; i++) {
      packets.push({
        fromIdx: Math.floor(Math.random() * NODE_COUNT),
        toIdx: Math.floor(Math.random() * NODE_COUNT),
        progress: Math.random(),
        speed: 0.006 + Math.random() * 0.01,
      })
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height)

      // Parallax shift from spatial pointer
      const offsetX = px * 15
      const offsetY = py * 15

      // Draw subtle spatial grid lines
      ctx.save()
      ctx.strokeStyle = 'rgba(201, 214, 227, 0.03)'
      ctx.lineWidth = 1
      const gridSize = 64
      const startX = (offsetX % gridSize) - gridSize
      const startY = (offsetY % gridSize) - gridSize

      for (let x = startX; x < width + gridSize; x += gridSize) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
        ctx.stroke()
      }
      for (let y = startY; y < height + gridSize; y += gridSize) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
        ctx.stroke()
      }
      ctx.restore()

      // Update & render nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        n.x += n.vx
        n.y += n.vy

        // Wrap around boundaries
        if (n.x < 0) n.x = width
        if (n.x > width) n.x = 0
        if (n.y < 0) n.y = height
        if (n.y > height) n.y = 0

        n.pulsePhase += n.pulseSpeed
        const currentRadius = n.radius + Math.sin(n.pulsePhase) * 0.6

        const drawX = n.x + offsetX * 0.5
        const drawY = n.y + offsetY * 0.5

        // Connect nearby nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const n2 = nodes[j]
          const dx = (n.x + offsetX * 0.5) - (n2.x + offsetX * 0.5)
          const dy = (n.y + offsetY * 0.5) - (n2.y + offsetY * 0.5)
          const dist = Math.sqrt(dx * dx + dy * dy)
          const maxDist = 150

          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.22
            ctx.beginPath()
            ctx.moveTo(drawX, drawY)
            ctx.lineTo(n2.x + offsetX * 0.5, n2.y + offsetY * 0.5)
            ctx.strokeStyle = i % 2 === 0
              ? `rgba(166, 124, 61, ${alpha})`
              : `rgba(76, 184, 196, ${alpha})`
            ctx.lineWidth = 0.8
            ctx.stroke()
          }
        }

        // Draw node circle + glow
        ctx.beginPath()
        ctx.arc(drawX, drawY, Math.max(0.5, currentRadius), 0, Math.PI * 2)
        ctx.fillStyle = n.baseColor
        ctx.shadowColor = n.glowColor
        ctx.shadowBlur = 8
        ctx.fill()
        ctx.shadowBlur = 0
      }

      // Render traveling light packets along node connections
      for (const p of packets) {
        p.progress += p.speed
        if (p.progress >= 1) {
          p.progress = 0
          p.fromIdx = Math.floor(Math.random() * nodes.length)
          p.toIdx = Math.floor(Math.random() * nodes.length)
        }

        const n1 = nodes[p.fromIdx]
        const n2 = nodes[p.toIdx]
        if (!n1 || !n2) continue

        const x1 = n1.x + offsetX * 0.5
        const y1 = n1.y + offsetY * 0.5
        const x2 = n2.x + offsetX * 0.5
        const y2 = n2.y + offsetY * 0.5

        const dx = x2 - x1
        const dy = y2 - y1
        const dist = Math.sqrt(dx * dx + dy * dy)

        if (dist < 180 && dist > 10) {
          const curX = x1 + dx * p.progress
          const curY = y1 + dy * p.progress

          ctx.beginPath()
          ctx.arc(curX, curY, 2, 0, Math.PI * 2)
          ctx.fillStyle = '#FFFFFF'
          ctx.shadowColor = '#4CB8C4'
          ctx.shadowBlur = 10
          ctx.fill()
          ctx.shadowBlur = 0
        }
      }

      animId = requestAnimationFrame(render)
    }

    render()

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(animId)
    }
  }, [px, py])

  return (
    <div
      aria-label="Schematic Environment Loader"
      onClick={handleComplete}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#060E18',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        perspective: '1200px',
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'scale(1.04)' : 'scale(1)',
        transition: exiting
          ? 'opacity 600ms cubic-bezier(0.16, 1, 0.3, 1), transform 600ms cubic-bezier(0.16, 1, 0.3, 1)'
          : 'opacity 300ms ease-out',
        cursor: 'pointer',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* ─── Layer 1: Ambient Glowing Atmospheric Nebulae ─── */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: `
            radial-gradient(circle at 50% 45%, rgba(166, 124, 61, 0.18) 0%, rgba(6, 14, 24, 0) 55%),
            radial-gradient(circle at 80% 25%, rgba(76, 184, 196, 0.12) 0%, rgba(6, 14, 24, 0) 50%),
            radial-gradient(circle at 20% 75%, rgba(76, 184, 196, 0.09) 0%, rgba(6, 14, 24, 0) 50%)
          `,
          transform: `translate3d(${px * -10}px, ${py * -10}px, 0)`,
          transition: 'transform 0.15s ease-out',
        }}
      />

      {/* ─── Layer 2: Interactive Constellation & Node Canvas ─── */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: 0.85,
        }}
      />

      {/* ─── Layer 3: Rotating Holographic Blueprint Calibration Reticle & Radar Scanner ─── */}
      <div
        style={{
          position: 'absolute',
          width: 'min(720px, 92vw)',
          height: 'min(720px, 92vw)',
          borderRadius: '50%',
          pointerEvents: 'none',
          transform: `translate3d(${px * 12}px, ${py * 12}px, 0)`,
          transition: 'transform 0.12s ease-out',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Outer Ring — Rotating Clockwise */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '1px dashed rgba(166, 124, 61, 0.22)',
            animation: 'ldr-spin 45s linear infinite',
          }}
        />

        {/* Inner Ring with Cardinal Ticks — Rotating Counter-Clockwise */}
        <div
          style={{
            position: 'absolute',
            inset: '14%',
            borderRadius: '50%',
            border: '1px solid rgba(76, 184, 196, 0.18)',
            borderStyle: 'dashed',
            animation: 'ldr-spin-reverse 30s linear infinite',
          }}
        />

        {/* Core Range Ring */}
        <div
          style={{
            position: 'absolute',
            inset: '32%',
            borderRadius: '50%',
            border: '1px solid rgba(201, 214, 227, 0.08)',
          }}
        />

        {/* 360° Rotating Radar Sweep */}
        <div
          style={{
            position: 'absolute',
            inset: '2%',
            borderRadius: '50%',
            background: 'conic-gradient(from 0deg, transparent 0deg, transparent 310deg, rgba(76, 184, 196, 0.12) 360deg)',
            animation: 'ldr-spin 4s linear infinite',
            filter: 'blur(1px)',
          }}
        />

        {/* Center Crosshair Lines */}
        <div
          style={{
            position: 'absolute',
            width: '100%',
            height: '1px',
            background: 'linear-gradient(90deg, transparent, rgba(166, 124, 61, 0.15) 20%, rgba(166, 124, 61, 0.15) 80%, transparent)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            height: '100%',
            width: '1px',
            background: 'linear-gradient(180deg, transparent, rgba(166, 124, 61, 0.15) 20%, rgba(166, 124, 61, 0.15) 80%, transparent)',
          }}
        />
      </div>

      {/* ─── Layer 4: Vertical Laser Scanline ─── */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          height: '2px',
          background: 'linear-gradient(90deg, transparent 5%, rgba(76, 184, 196, 0.45) 50%, transparent 95%)',
          boxShadow: '0 0 14px rgba(76, 184, 196, 0.5)',
          animation: 'ldr-scanline 3.2s ease-in-out infinite',
          pointerEvents: 'none',
        }}
      />

      {/* ─── Layer 5: 4-Corner Telemetry HUD Readouts ─── */}
      {/* Top Left */}
      <div
        style={{
          position: 'absolute',
          top: '24px',
          left: '28px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.55rem',
          letterSpacing: '0.12em',
          color: 'rgba(201, 214, 227, 0.45)',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4CB8C4', boxShadow: '0 0 8px #4CB8C4' }} />
          <span style={{ color: '#4CB8C4', fontWeight: 600 }}>SYS ONLINE</span>
          <span>·</span>
          <span>{fps} FPS</span>
        </div>
        <div>
          COORD: [X: {(px * 4).toFixed(1)}, Y: {(py * 4).toFixed(1)}, Z: {(rotateX * 2).toFixed(1)}]
        </div>
      </div>

      {/* Top Right */}
      <div
        style={{
          position: 'absolute',
          top: '24px',
          right: '28px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '4px',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.55rem',
          letterSpacing: '0.12em',
          color: 'rgba(201, 214, 227, 0.45)',
          pointerEvents: 'none',
        }}
      >
        <div style={{ color: '#A67C3D', fontWeight: 600 }}>SCHEMATIC KERNEL v2.4.0</div>
        <div>SPATIAL ENGINE READY</div>
      </div>

      {/* Bottom Left */}
      <div
        style={{
          position: 'absolute',
          bottom: '24px',
          left: '28px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.55rem',
          letterSpacing: '0.12em',
          color: 'rgba(201, 214, 227, 0.4)',
          pointerEvents: 'none',
        }}
      >
        <div>NODE TOPOLOGY: RESOLVED (48 ENTITIES)</div>
        <div>LATENCY: 8ms · BUFFER: ALLOCATED</div>
      </div>

      {/* Bottom Right — Instant Skip Action Prompt */}
      <div
        style={{
          position: 'absolute',
          bottom: '24px',
          right: '28px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.58rem',
          letterSpacing: '0.15em',
          color: '#A67C3D',
          padding: '6px 12px',
          borderRadius: '4px',
          background: 'rgba(166, 124, 61, 0.08)',
          border: '1px solid rgba(166, 124, 61, 0.25)',
          boxShadow: '0 0 15px rgba(166, 124, 61, 0.1)',
          animation: 'ldr-pulse 2s ease-in-out infinite',
        }}
      >
        <span style={{ color: '#F4F2EC' }}>CLICK OR PRESS ANY KEY TO ENTER</span>
        <span style={{ fontSize: '0.75rem' }}>›</span>
      </div>

      <CornerBrackets visible={true} />

      {/* ─── Layer 6: Central 3D Spatial Tilt Pop-Up Container ─── */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: 'min(400px, 90vw)',
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(32px)`,
          transition: 'transform 0.1s ease-out',
          transformStyle: 'preserve-3d',
          animation: 'ldr-pop-in 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.2) forwards',
          background: 'rgba(10, 22, 38, 0.55)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(166, 124, 61, 0.25)',
          padding: '2rem 1.75rem',
          borderRadius: '8px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(166, 124, 61, 0.15)',
        }}
      >
        <p
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.52rem',
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: 'rgba(166,124,61,0.85)',
            marginBottom: '0.9rem',
          }}
        >
          SPATIAL PERSPECTIVE · AR/VR READY · v2.4
        </p>

        {/* Schematic Brand Icon */}
        <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
          <img
            src="/Fav.png"
            alt="Schematic Icon"
            style={{
              width: '52px',
              height: '52px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 0 14px rgba(166, 124, 61, 0.45))',
            }}
          />
        </div>

        {/* Schematic Title */}
        <div style={{ overflow: 'hidden', marginBottom: '0.4rem' }}>
          <h1
            style={{
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              fontWeight: 800,
              fontSize: 'clamp(2.5rem, 8vw, 3.8rem)',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              lineHeight: 1,
              color: '#F4F2EC',
              margin: 0,
              textShadow: '0 0 24px rgba(244, 242, 236, 0.2)',
            }}
          >
            <span style={{ color: '#A67C3D' }}>SCH</span>EMATIC
          </h1>
        </div>

        {/* Live Typewriter Tagline */}
        <p
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.58rem',
            letterSpacing: '0.12em',
            color: 'rgba(201,214,227,0.55)',
            marginBottom: '2rem',
            minHeight: '1.4em',
            textAlign: 'center',
            maxWidth: '36ch',
          }}
        >
          {tagTyped}
          <span style={{ opacity: statusIdx >= STATUS_SEQUENCE.length - 1 ? 0 : 1, color: '#A67C3D' }}>|</span>
        </p>

        {/* Status Sequence Checklist */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginBottom: '1.6rem',
          }}
        >
          {STATUS_SEQUENCE.map((s, i) => {
            const isDone = doneLines[i]
            const isCurrent = statusIdx === i
            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  opacity: isDone || isCurrent ? 1 : 0.25,
                  transform: isDone || isCurrent ? 'translateX(0)' : 'translateX(-6px)',
                  transition: 'opacity 200ms ease-out, transform 200ms ease-out',
                }}
              >
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: isDone ? '#6E8B5C' : isCurrent ? '#A67C3D' : 'rgba(201,214,227,0.2)',
                    boxShadow: isDone
                      ? '0 0 8px rgba(110,139,92,0.9)'
                      : isCurrent
                      ? '0 0 8px rgba(166,124,61,0.85)'
                      : 'none',
                    transition: 'background 200ms, box-shadow 200ms',
                  }}
                />
                <p
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.58rem',
                    letterSpacing: '0.08em',
                    color: isDone
                      ? 'rgba(110,139,92,0.95)'
                      : isCurrent
                      ? '#F4F2EC'
                      : 'rgba(201,214,227,0.35)',
                    transition: 'color 200ms',
                  }}
                >
                  {isDone ? '✓ ' : '› '}{s.label}
                </p>
              </div>
            )
          })}
        </div>

        {/* High-Precision Glowing Progress Bar */}
        <div
          style={{
            width: '100%',
            height: '2px',
            background: 'rgba(201,214,227,0.1)',
            marginBottom: '0.75rem',
            position: 'relative',
            overflow: 'hidden',
            borderRadius: '1px',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              bottom: 0,
              width: `${barW}%`,
              background: 'linear-gradient(90deg, #A67C3D, #4CB8C4)',
              boxShadow: '0 0 10px rgba(76, 184, 196, 0.8)',
              transition: 'width 60ms linear',
            }}
          />
        </div>

        {/* Progress Footer Info */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.54rem',
              letterSpacing: '0.14em',
              fontWeight: 600,
              color: '#A67C3D',
            }}
          >
            {Math.round(barW)}%
          </p>
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.52rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'rgba(201,214,227,0.4)',
            }}
          >
            SCHEMATIC 3D CANVAS ENGINE
          </p>
        </div>
      </div>

      {/* Embedded Dynamic CSS Keyframes */}
      <style>{`
        @keyframes ldr-pop-in {
          0% {
            opacity: 0;
            transform: scale(0.88) translateY(18px);
          }
          70% {
            opacity: 1;
            transform: scale(1.02) translateY(-2px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes ldr-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes ldr-spin-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes ldr-scanline {
          0% {
            top: -5%;
            opacity: 0;
          }
          15% {
            opacity: 0.8;
          }
          85% {
            opacity: 0.8;
          }
          100% {
            top: 105%;
            opacity: 0;
          }
        }
        @keyframes ldr-pulse {
          0%, 100% {
            opacity: 0.8;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.02);
            box-shadow: 0 0 20px rgba(166, 124, 61, 0.25);
          }
        }
      `}</style>
    </div>
  )
}

function CornerBrackets({ visible }: { visible: boolean }) {
  const size = 28
  const gap = 210
  const corners = [
    {
      style: { top: `calc(50% - ${gap}px)`, left: `calc(50% - ${gap}px)`, transform: 'translate(-100%,-100%)' },
      borders: { borderTop: '2px solid rgba(166,124,61,0.5)', borderLeft: '2px solid rgba(166,124,61,0.5)' },
    },
    {
      style: { top: `calc(50% - ${gap}px)`, left: `calc(50% + ${gap}px)`, transform: 'translate(0,-100%)' },
      borders: { borderTop: '2px solid rgba(166,124,61,0.5)', borderRight: '2px solid rgba(166,124,61,0.5)' },
    },
    {
      style: { top: `calc(50% + ${gap}px)`, left: `calc(50% - ${gap}px)`, transform: 'translate(-100%,0)' },
      borders: { borderBottom: '2px solid rgba(166,124,61,0.5)', borderLeft: '2px solid rgba(166,124,61,0.5)' },
    },
    {
      style: { top: `calc(50% + ${gap}px)`, left: `calc(50% + ${gap}px)` },
      borders: { borderBottom: '2px solid rgba(166,124,61,0.5)', borderRight: '2px solid rgba(166,124,61,0.5)' },
    },
  ] as const

  return (
    <>
      {corners.map((c, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            ...(c.style as React.CSSProperties),
            ...(c.borders as React.CSSProperties),
            opacity: visible ? 1 : 0,
            transition: `opacity 400ms ${i * 50}ms cubic-bezier(0.16,1,0.3,1)`,
            pointerEvents: 'none',
          }}
        />
      ))}
    </>
  )
}
