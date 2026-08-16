import React, { useRef, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

interface NodeItem {
  id: string
  label: string
  sublabel: string
  x: number // normalized 0..1
  y: number // normalized 0..1
  status: string
  color: string
}

const LOGIN_NODES: NodeItem[] = [
  { id: '1', label: 'IDENTITY', sublabel: 'CLIENT PAYLOAD', x: 0.22, y: 0.32, status: 'VERIFIED', color: '#A67C3D' },
  { id: '2', label: 'TLS 1.3', sublabel: 'CRYPTO GATE', x: 0.48, y: 0.24, status: 'ACTIVE', color: '#4CB8C4' },
  { id: '3', label: 'JWT CLAIM', sublabel: 'AUTHORIZER', x: 0.76, y: 0.42, status: 'VALIDATED', color: '#A67C3D' },
  { id: '4', label: '3D CANVAS', sublabel: 'SPATIAL ENGINE', x: 0.42, y: 0.68, status: 'ONLINE', color: '#C9D6E3' },
]

const REGISTER_NODES: NodeItem[] = [
  { id: '1', label: 'NEW ARCHITECT', sublabel: 'IDENTITY SEED', x: 0.22, y: 0.32, status: 'INITIALIZING', color: '#4CB8C4' },
  { id: '2', label: 'PASS HASH', sublabel: 'PROVISIONING', x: 0.48, y: 0.24, status: 'SALTED', color: '#A67C3D' },
  { id: '3', label: 'WORKSPACE', sublabel: 'SCHEMA ALLOCATOR', x: 0.76, y: 0.42, status: 'CREATED', color: '#4CB8C4' },
  { id: '4', label: 'SCHEMATIC v2', sublabel: 'FULL ENGINE', x: 0.42, y: 0.68, status: 'UNLOCKED', color: '#C9D6E3' },
]

const EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [0, 3],
]

export default function AuthLeftPanel({ type }: { type: 'login' | 'register' }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [pointer, setPointer] = useState({ x: 0, y: 0 })
  const nodes = type === 'login' ? LOGIN_NODES : REGISTER_NODES

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const y = -((e.clientY - rect.top) / rect.height - 0.5) * 2
    setPointer({ x, y })
  }

  // Interactive 60fps Canvas for 3D Node Topology & Particles
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number
    let width = (canvas.width = canvas.parentElement?.clientWidth || 600)
    let height = (canvas.height = canvas.parentElement?.clientHeight || 800)

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return
      width = canvas.width = canvas.parentElement.clientWidth
      height = canvas.height = canvas.parentElement.clientHeight
    }
    window.addEventListener('resize', handleResize)

    // Ambient floating particles
    const particles = Array.from({ length: 45 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: 1 + Math.random() * 2,
      color: Math.random() > 0.5 ? '#A67C3D' : '#4CB8C4',
      alpha: 0.2 + Math.random() * 0.5,
    }))

    // Data packets traveling along edges
    const packets = EDGES.map(() => ({
      progress: Math.random(),
      speed: 0.008 + Math.random() * 0.008,
    }))

    let time = 0
    const render = () => {
      time++
      ctx.clearRect(0, 0, width, height)

      const px = pointer.x * 18
      const py = -pointer.y * 18

      // Draw subtle background grid
      ctx.save()
      ctx.strokeStyle = 'rgba(201, 214, 227, 0.035)'
      ctx.lineWidth = 1
      const gridSize = 40
      const startX = (px % gridSize) - gridSize
      const startY = (py % gridSize) - gridSize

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

      // Draw rotating concentric holographic rings in center
      const centerX = width * 0.48 + px * 0.5
      const centerY = height * 0.44 + py * 0.5

      ctx.save()
      ctx.strokeStyle = 'rgba(166, 124, 61, 0.15)'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 8])
      ctx.beginPath()
      ctx.arc(centerX, centerY, 140, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = 'rgba(76, 184, 196, 0.12)'
      ctx.beginPath()
      ctx.arc(centerX, centerY, 90, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      // Render floating particles
      for (const pt of particles) {
        pt.x += pt.vx
        pt.y += pt.vy
        if (pt.x < 0) pt.x = width
        if (pt.x > width) pt.x = 0
        if (pt.y < 0) pt.y = height
        if (pt.y > height) pt.y = 0

        ctx.beginPath()
        ctx.arc(pt.x + px * 0.2, pt.y + py * 0.2, pt.r, 0, Math.PI * 2)
        ctx.fillStyle = pt.color
        ctx.globalAlpha = pt.alpha
        ctx.fill()
        ctx.globalAlpha = 1
      }

      // Calculate node screen positions with float bobbing
      const nodePos = nodes.map((n, i) => {
        const bob = Math.sin(time * 0.03 + i * 1.5) * 6
        return {
          x: n.x * width + px + (i === 1 ? -10 : i === 2 ? 10 : 0),
          y: n.y * height + py + bob,
        }
      })

      // Draw connecting edges
      EDGES.forEach(([src, dst], idx) => {
        const p1 = nodePos[src]
        const p2 = nodePos[dst]
        if (!p1 || !p2) return

        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.strokeStyle = idx % 2 === 0 ? 'rgba(166, 124, 61, 0.35)' : 'rgba(76, 184, 196, 0.35)'
        ctx.lineWidth = 1.5
        ctx.stroke()

        // Render light packet along edge
        const pkt = packets[idx]
        if (pkt) {
          pkt.progress = (pkt.progress + pkt.speed) % 1
          const curX = p1.x + (p2.x - p1.x) * pkt.progress
          const curY = p1.y + (p2.y - p1.y) * pkt.progress

          ctx.beginPath()
          ctx.arc(curX, curY, 3, 0, Math.PI * 2)
          ctx.fillStyle = '#FFFFFF'
          ctx.shadowColor = idx % 2 === 0 ? '#A67C3D' : '#4CB8C4'
          ctx.shadowBlur = 10
          ctx.fill()
          ctx.shadowBlur = 0
        }
      })

      // Render 3D Spatial Nodes
      nodes.forEach((n, i) => {
        const pos = nodePos[i]
        if (!pos) return

        const cardW = 120
        const cardH = 48
        const cardX = pos.x - cardW / 2
        const cardY = pos.y - cardH / 2

        // Card Glow Backdrop
        ctx.save()
        ctx.fillStyle = 'rgba(6, 14, 24, 0.85)'
        ctx.strokeStyle = n.color
        ctx.lineWidth = 1.2
        ctx.shadowColor = n.color
        ctx.shadowBlur = 14

        // Draw rounded rectangle
        ctx.beginPath()
        ctx.roundRect(cardX, cardY, cardW, cardH, 6)
        ctx.fill()
        ctx.stroke()
        ctx.restore()

        // Node Status Dot
        ctx.beginPath()
        ctx.arc(cardX + 12, cardY + 14, 3, 0, Math.PI * 2)
        ctx.fillStyle = n.color
        ctx.fill()

        // Node Title Text
        ctx.font = "bold 9px 'JetBrains Mono', monospace"
        ctx.fillStyle = '#F4F2EC'
        ctx.fillText(n.label, cardX + 22, cardY + 17)

        // Node Subtitle Text
        ctx.font = "600 7px 'JetBrains Mono', monospace"
        ctx.fillStyle = 'rgba(201, 214, 227, 0.6)'
        ctx.fillText(n.sublabel, cardX + 12, cardY + 34)

        // Status Badge Pill
        const badgeW = 44
        const badgeH = 12
        const badgeX = cardX + cardW - badgeW - 8
        const badgeY = cardY + 28

        ctx.fillStyle = 'rgba(201, 214, 227, 0.08)'
        ctx.strokeStyle = 'rgba(201, 214, 227, 0.15)'
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 3)
        ctx.fill()
        ctx.stroke()

        ctx.font = "600 6px 'JetBrains Mono', monospace"
        ctx.fillStyle = n.color
        ctx.fillText(n.status, badgeX + 4, badgeY + 8.5)
      })

      animId = requestAnimationFrame(render)
    }

    render()

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(animId)
    }
  }, [nodes, pointer])

  return (
    <div
      onMouseMove={handleMouseMove}
      className="hidden lg:flex flex-col justify-between w-1/2 h-full relative border-r border-chalk-line/15 bg-blueprint-ink overflow-hidden select-none"
      style={{
        backgroundImage: `
          radial-gradient(circle at 20% 25%, rgba(166, 124, 61, 0.15) 0%, transparent 50%),
          radial-gradient(circle at 80% 75%, rgba(76, 184, 196, 0.12) 0%, transparent 50%)
        `,
      }}
    >
      {/* ─── Top Brand Header ─── */}
      <div className="p-8 z-10 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link to="/" className="font-heading font-extrabold text-brass text-2xl tracking-widest uppercase hover:text-polished-brass transition-colors">
              SCHEMATIC
            </Link>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-brass/30 bg-brass/10 font-mono text-[9px] uppercase tracking-widest text-brass font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-brass animate-ping" />
              v2.4 SPATIAL
            </span>
          </div>
          <p className="font-mono text-xs text-chalk-line/60 mt-1 uppercase tracking-widest flex items-center gap-2">
            <span>3D Spatial Flow Engine</span>
            <span className="text-chalk-line/30">·</span>
            <span className="text-signal-cyan font-semibold">
              {type === 'login' ? 'AUTHENTICATION GATEWAY' : 'ARCHITECT INITIALIZATION'}
            </span>
          </p>
        </div>
      </div>

      {/* ─── Interactive 3D Spatial Canvas ─── */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>

      {/* ─── Floating Feature HUD Widget ─── */}
      <div className="px-8 z-10 pointer-events-none max-w-sm">
        {type === 'login' ? (
          <div className="pointer-events-auto rounded border border-chalk-line/15 bg-blueprint-ink/85 backdrop-blur-md p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-2">
              <span className="font-mono text-[10px] text-brass uppercase tracking-widest font-bold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-brass" />
                SECURITY TELEMETRY
              </span>
              <span className="font-mono text-[9px] text-signal-cyan font-semibold">99.98% SYNC</span>
            </div>
            <p className="font-body text-xs text-chalk-line/75 leading-relaxed">
              Zero-trust 3D spatial state persistence with TLS 1.3 protocol and encrypted session graph claims.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <span className="font-mono text-[9px] text-chalk-line/50 uppercase tracking-wider bg-chalk-line/5 border border-chalk-line/10 rounded px-2 py-0.5">
                AES-256
              </span>
              <span className="font-mono text-[9px] text-chalk-line/50 uppercase tracking-wider bg-chalk-line/5 border border-chalk-line/10 rounded px-2 py-0.5">
                JWT SECURE
              </span>
              <span className="font-mono text-[9px] text-brass uppercase tracking-wider bg-brass/10 border border-brass/25 rounded px-2 py-0.5 font-bold">
                60 FPS CANVAS
              </span>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto rounded border border-chalk-line/15 bg-blueprint-ink/85 backdrop-blur-md p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-2">
              <span className="font-mono text-[10px] text-signal-cyan uppercase tracking-widest font-bold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-signal-cyan animate-pulse" />
                ARCHITECT SUITE INCLUDED
              </span>
              <span className="font-mono text-[9px] text-brass font-bold">FREE TIER</span>
            </div>
            <ul className="space-y-1.5 font-mono text-[11px] text-chalk-line/80">
              <li className="flex items-center gap-2">
                <span className="text-brass font-bold">✓</span> Unlimited 3D Flow Explainer Cards
              </li>
              <li className="flex items-center gap-2">
                <span className="text-brass font-bold">✓</span> Real-Time Multi-User Spatial Cursors
              </li>
              <li className="flex items-center gap-2">
                <span className="text-brass font-bold">✓</span> 1-Click Interactive WebGL Embeds
              </li>
            </ul>
            <div className="mt-3 pt-2 border-t border-chalk-line/10 flex items-center justify-between text-[9px] font-mono text-chalk-line/50">
              <span>NO CREDIT CARD REQUIRED</span>
              <span className="text-brass font-bold">INSTANT ACCESS →</span>
            </div>
          </div>
        )}
      </div>

      {/* ─── Bottom Telemetry Status Bar ─── */}
      <div className="p-8 z-10">
        <div className="flex items-center justify-between border-t border-chalk-line/15 pt-4 bg-blueprint-ink/70 backdrop-blur-xs rounded px-3 py-2 border border-chalk-line/10">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-signal-cyan animate-pulse" />
            <span className="font-mono text-[10px] text-chalk-line/70 uppercase tracking-widest">
              Spatial tilt parallax and laser topology online
            </span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[10px]">
            <span className="text-chalk-line/40 hidden xl:inline">LATENCY: 8ms</span>
            <span className="text-brass font-bold uppercase tracking-widest">
              {type === 'login' ? 'SECURE TLS 1.3' : 'PROVISIONING READY'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
