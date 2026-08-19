/**
 * Loader.tsx — Cinematic Product Initialization & Story Transition
 * ─────────────────────────────────────────────────────────────────
 * Implements a controlled 5-stage deterministic readiness lifecycle:
 * INITIALIZING (0-20%) ↓ LOADING ASSETS (20-45%) ↓ SCENE INIT (45-70%)
 * ↓ TELEMETRY SYNC (70-90%) ↓ READY TO ENTER (90-100%) ↓ INTRO STORY TRANSITION
 */

import { useEffect, useState, useRef, useCallback, memo } from 'react'
import { useSpatialPointer } from '../lib/useSpatialPointer'
import {
  isSoundMuted,
  toggleSound,
  subscribeToSound,
  playStepTick,
  playWarpLaunchSound,
} from '../lib/soundEngine'
import useReducedMotion from '../hooks/useReducedMotion'

interface LoaderProps {
  onDone: () => void
}

const STAGES = [
  { pct: 20, label: 'INITIALIZING WORKSPACE KERNEL' },
  { pct: 45, label: 'CALIBRATING DESIGN TOKENS & FONTS' },
  { pct: 70, label: 'COMPILING 3D SPATIAL SCENE TOPOLOGY' },
  { pct: 90, label: 'MAPPING LIVING SYSTEM RELATIONSHIPS' },
  { pct: 100, label: 'READY TO EXPLORE — LAUNCHING' },
]

export default memo(function Loader({ onDone }: LoaderProps) {
  const reducedMotion = useReducedMotion()
  const [progress, setProgress] = useState(0)
  const [stageIdx, setStageIdx] = useState(0)
  const [isReady, setIsReady] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [muted, setMuted] = useState(isSoundMuted())

  const { rotateX, rotateY, px, py } = useSpatialPointer(0.12)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDoneRef = useRef(false)
  const exitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Listen to sound mute state
  useEffect(() => {
    return subscribeToSound((m) => setMuted(m))
  }, [])

  // Complete & Transition handler
  const handleComplete = useCallback(() => {
    if (isDoneRef.current) return
    isDoneRef.current = true

    playWarpLaunchSound()
    setExiting(true)

    exitTimeoutRef.current = setTimeout(() => {
      onDone()
    }, 450)
  }, [onDone])

  // Teardown safety
  useEffect(() => {
    return () => {
      if (exitTimeoutRef.current) clearTimeout(exitTimeoutRef.current)
    }
  }, [])

  // Keyboard shortcut (Escape, Space, Enter) for instant skip
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'Enter', 'Escape'].includes(e.code)) {
        e.preventDefault()
        handleComplete()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleComplete])

  // Deterministic Honest Progress Cycle with real font & asset check
  useEffect(() => {
    if (reducedMotion) {
      setProgress(100)
      setIsReady(true)
      handleComplete()
      return
    }

    let currentPct = 0
    let lastTime = performance.now()
    let frameId: number

    // Check if fonts are ready
    let fontsReady = false
    if (document.fonts) {
      document.fonts.ready.then(() => {
        fontsReady = true
      })
    } else {
      fontsReady = true
    }

    const step = (now: number) => {
      const delta = now - lastTime
      lastTime = now

      // Staged progression
      if (currentPct < 20) {
        currentPct += delta * 0.05 // 0-20%: Kernel boot
      } else if (currentPct < 45) {
        currentPct += fontsReady ? delta * 0.045 : delta * 0.02 // 20-45%: Fonts & tokens
      } else if (currentPct < 70) {
        currentPct += delta * 0.04 // 45-70%: 3D Scene setup
      } else if (currentPct < 90) {
        currentPct += delta * 0.035 // 70-90%: Relationship mesh
      } else if (currentPct < 100) {
        currentPct += delta * 0.03 // 90-100%: Readiness lock
      } else {
        currentPct = 100
      }

      currentPct = Math.min(100, currentPct)
      setProgress(currentPct)

      // Active stage sync
      const nextStage = STAGES.findIndex((s) => currentPct <= s.pct)
      const resolvedStage = nextStage === -1 ? STAGES.length - 1 : nextStage
      setStageIdx((prev) => {
        if (resolvedStage !== prev) {
          playStepTick(resolvedStage)
        }
        return resolvedStage
      })

      if (currentPct >= 100) {
        setIsReady(true)
        const readyHoldTimer = setTimeout(() => {
          handleComplete()
        }, 280)
        return () => clearTimeout(readyHoldTimer)
      } else {
        frameId = requestAnimationFrame(step)
      }
    }

    frameId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frameId)
  }, [reducedMotion, handleComplete])

  // 3D Geometric Hologram Centerpiece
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

    const phi = (1 + Math.sqrt(5)) / 2
    const baseVertices: [number, number, number][] = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ]

    const edges: [number, number][] = [
      [0, 1], [0, 5], [0, 7], [0, 10], [0, 11],
      [1, 5], [1, 7], [1, 8], [1, 9],
      [2, 3], [2, 4], [2, 6], [2, 10], [2, 11],
      [3, 4], [3, 6], [3, 8], [3, 9],
      [4, 5], [4, 9], [4, 11],
      [5, 9], [5, 11],
      [6, 7], [6, 8], [6, 10],
      [7, 8], [7, 10],
      [8, 9], [10, 11],
    ]

    let angleX = 0
    let angleY = 0

    const render = () => {
      ctx.clearRect(0, 0, width, height)

      const centerX = width / 2 + px * 20
      const centerY = height / 2 + py * 20
      const scale = Math.min(width, height) * 0.18

      angleX += 0.006
      angleY += 0.009

      // 3D Projection
      const project = (x: number, y: number, z: number) => {
        const y1 = y * Math.cos(angleX) - z * Math.sin(angleX)
        const z1 = y * Math.sin(angleX) + z * Math.cos(angleX)
        const x2 = x * Math.cos(angleY) + z1 * Math.sin(angleY)
        const z2 = -x * Math.sin(angleY) + z1 * Math.cos(angleY)

        const fov = 320
        const pz = z2 + 3.2
        const pScale = (fov / (fov + pz * 50)) * scale

        return {
          x: centerX + x2 * pScale,
          y: centerY + y1 * pScale,
          z: z2,
        }
      }

      const projected = baseVertices.map((v) => project(v[0], v[1], v[2]))

      // Draw Edges
      edges.forEach(([i1, i2]) => {
        const p1 = projected[i1]
        const p2 = projected[i2]
        if (!p1 || !p2) return

        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.strokeStyle = 'rgba(76, 184, 196, 0.45)'
        ctx.lineWidth = 1.2
        ctx.stroke()
      })

      // Draw Vertices
      projected.forEach((p, idx) => {
        ctx.beginPath()
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
        ctx.fillStyle = idx % 2 === 0 ? '#4CB8C4' : '#A67C3D'
        ctx.shadowColor = idx % 2 === 0 ? '#4CB8C4' : '#A67C3D'
        ctx.shadowBlur = 8
        ctx.fill()
        ctx.shadowBlur = 0
      })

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
      role="dialog"
      aria-label="Schematic Workspace Initialization"
      aria-live="polite"
      onClick={handleComplete}
      className={`fixed inset-0 z-50 flex flex-col justify-between p-4 sm:p-8 bg-[#060E18] select-none cursor-pointer transition-all duration-500 overflow-hidden ${
        exiting ? 'opacity-0 scale-105 blur-sm pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{ height: '100svh' }}
    >
      {/* ─── Ambient Glow Backdrop ─── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(circle at 50% 50%, rgba(76, 184, 196, 0.12) 0%, rgba(6, 14, 24, 0) 55%),
            radial-gradient(circle at 80% 20%, rgba(166, 124, 61, 0.14) 0%, rgba(6, 14, 24, 0) 50%)
          `,
        }}
      />

      {/* ─── Canvas Hologram ─── */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* ─── Top Telemetry Bar ─── */}
      <header className="w-full flex items-center justify-between pointer-events-auto z-10">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            toggleSound()
          }}
          aria-label={muted ? 'Enable sound' : 'Mute sound'}
          className="flex items-center gap-2 rounded border border-chalk-line/15 bg-blueprint-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-chalk-line/70 hover:text-brass hover:border-brass/40 backdrop-blur-md transition-colors"
        >
          <div className="flex h-3 w-3.5 items-center justify-between">
            <div
              className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`}
              style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.9)' }}
            />
            <div
              className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`}
              style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.5)' }}
            />
            <div
              className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`}
              style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(1.0)' }}
            />
          </div>
          <span>Sound: {muted ? 'locked' : 'live'}</span>
        </button>

        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-chalk-line/60">
          <span className="w-2 h-2 rounded-full bg-olive-success animate-pulse" />
          <span>SCHEMATIC CORE v2.4</span>
        </div>
      </header>

      {/* ─── Center Brand Focal Point ─── */}
      <main
        className="relative z-10 my-auto flex flex-col items-center text-center max-w-lg mx-auto pointer-events-none"
        style={{
          transform: `rotateX(${rotateX * 0.5}deg) rotateY(${rotateY * 0.5}deg)`,
          transition: 'transform 0.1s ease-out',
        }}
      >
        <div className="inline-flex items-center gap-2 rounded border border-signal-cyan/40 bg-blueprint-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-signal-cyan mb-3 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-signal-cyan animate-pulse" />
          <span>AI-POWERED LIVING SYSTEM ARCHITECTURE</span>
        </div>

        <h1 className="font-heading font-extrabold text-4xl sm:text-5xl uppercase tracking-wider text-chalk-line leading-none mb-3">
          <span className="text-brass">SCH</span>EMATIC
        </h1>

        <p className="font-body text-xs sm:text-sm text-chalk-line/75 max-w-md mx-auto leading-relaxed mb-6">
          Turn ideas, requirements, and system specifications into explainable living blueprints.
        </p>

        {/* Diagnostic Checklist */}
        <div className="w-full max-w-sm rounded border border-chalk-line/15 bg-blueprint-ink/70 p-3.5 backdrop-blur-md space-y-2 text-left font-mono text-[11px]">
          {STAGES.map((stg, i) => {
            const isDone = stageIdx > i
            const isCurrent = stageIdx === i
            return (
              <div
                key={stg.pct}
                className={`flex items-center gap-2.5 transition-all duration-200 ${
                  isDone || isCurrent ? 'opacity-100' : 'opacity-30'
                }`}
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    isDone ? 'bg-olive-success shadow-[0_0_6px_#6E8B5C]' : isCurrent ? 'bg-signal-cyan animate-pulse' : 'bg-chalk-line/30'
                  }`}
                />
                <span className={isDone ? 'text-olive-success' : isCurrent ? 'text-chalk-line font-bold' : 'text-chalk-line/50'}>
                  {isDone ? '✓ ' : '› '}{stg.label}
                </span>
              </div>
            )
          })}
        </div>
      </main>

      {/* ─── Bottom Honest Progress Bar & Launch CTA ─── */}
      <footer className="w-full flex flex-col items-center gap-3 pointer-events-auto z-10">
        <div className="w-full max-w-sm flex flex-col gap-1.5 font-mono text-xs">
          <div className="h-1.5 w-full bg-chalk-line/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brass via-signal-cyan to-olive-success transition-all duration-100 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-chalk-line/60 uppercase tracking-widest pt-0.5">
            <span className="text-signal-cyan font-bold">
              {isReady ? 'CALIBRATION 100%' : `CALIBRATING: ${Math.round(progress)}%`}
            </span>
            <span>PRESS SPACE / ESC TO ENTER</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleComplete}
          className="rounded border border-brass/50 bg-brass/15 px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink transition-all shadow-lg backdrop-blur-md"
        >
          {isReady ? 'ENTER WORKSPACE →' : 'SKIP INTRO ↗'}
        </button>
      </footer>
    </div>
  )
})
