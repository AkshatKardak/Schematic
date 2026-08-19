import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { playLoginSuccessSound, playStepTick, playWarpLaunchSound } from '../lib/soundEngine'

interface LoginAnimationOverlayProps {
  userName?: string
  onComplete: () => void
}

const VERIFY_STEPS = [
  'Cryptographic Auth Token Verified',
  'Mounting Spatial Canvas Shaders',
  'Synchronizing Vector Topology Mesh',
  'Initializing Anomaly Triage Engine',
  'Workspace Calibrated — Session Ready',
]

export default function LoginAnimationOverlay({ userName = 'Architect', onComplete }: LoginAnimationOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [progress, setProgress] = useState(0)
  const [activeStep, setActiveStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<boolean[]>([true, false, false, false, false])

  useEffect(() => {
    // Play login authorization melodic chime
    playLoginSuccessSound()

    // 1. Particle Canvas Setup
    const canvas = canvasRef.current
    let animId: number
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        const width = (canvas.width = window.innerWidth)
        const height = (canvas.height = window.innerHeight)
        const centerX = width / 2
        const centerY = height / 2

        interface Particle {
          x: number
          y: number
          radius: number
          angle: number
          dist: number
          speed: number
          color: string
        }

        const particles: Particle[] = []
        for (let i = 0; i < 90; i++) {
          particles.push({
            x: centerX,
            y: centerY,
            radius: 1 + Math.random() * 2,
            angle: Math.random() * Math.PI * 2,
            dist: 40 + Math.random() * 300,
            speed: 0.02 + Math.random() * 0.03,
            color: i % 2 === 0 ? '#A67C3D' : '#4CB8C4',
          })
        }

        const render = () => {
          ctx.clearRect(0, 0, width, height)
          particles.forEach((p) => {
            p.angle += p.speed
            // Spiral inward towards center
            p.dist = Math.max(10, p.dist - 0.4)
            p.x = centerX + Math.cos(p.angle) * p.dist
            p.y = centerY + Math.sin(p.angle) * p.dist

            ctx.beginPath()
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
            ctx.fillStyle = p.color
            ctx.shadowColor = p.color
            ctx.shadowBlur = 10
            ctx.fill()
            ctx.shadowBlur = 0
          })
          animId = requestAnimationFrame(render)
        }
        render()
      }
    }

    // 2. GSAP Timeline Progression
    const progressObj = { val: 0 }
    const tl = gsap.timeline({
      onComplete: () => {
        playWarpLaunchSound()
        // Smooth iris exit
        gsap.to(containerRef.current, {
          opacity: 0,
          scale: 1.08,
          duration: 0.5,
          ease: 'power2.inOut',
          onComplete,
        })
      },
    })

    // Animate progress 0 -> 100%
    tl.to(progressObj, {
      val: 100,
      duration: 1.8,
      ease: 'power2.out',
      onUpdate: () => {
        const p = Math.round(progressObj.val)
        setProgress(p)
        const stepIdx = Math.min(VERIFY_STEPS.length - 1, Math.floor((p / 100) * VERIFY_STEPS.length))
        setActiveStep(stepIdx)
        setCompletedSteps((prev) => {
          const next = [...prev]
          for (let i = 0; i <= stepIdx; i++) next[i] = true
          return next
        })
        if (p % 20 === 0 && p > 0 && p < 100) {
          playStepTick(Math.floor(p / 20))
        }
      },
    })

    return () => {
      tl.kill()
      if (animId) cancelAnimationFrame(animId)
    }
  }, [onComplete])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-blueprint-ink select-none overflow-hidden"
      style={{ perspective: '1000px' }}
    >
      {/* Background Particle Convergence Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none opacity-80"
      />

      {/* Atmospheric Glow */}
      <div className="absolute inset-0 bg-radial from-brass/15 via-transparent to-blueprint-ink pointer-events-none" />

      {/* Rotating Hexagonal HUD Reticle */}
      <div className="absolute w-80 h-80 sm:w-96 sm:h-96 pointer-events-none flex items-center justify-center">
        {/* Outer Ring */}
        <div className="absolute inset-0 rounded-full border border-dashed border-brass/30 animate-spin [animation-duration:20s]" />
        {/* Inner Ring */}
        <div className="absolute inset-10 rounded-full border border-signal-cyan/20 border-dashed animate-spin [animation-duration:12s] [animation-direction:reverse]" />
        {/* Core Laser Crosshair */}
        <div className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-brass/40 to-transparent" />
        <div className="absolute inset-y-0 w-px bg-gradient-to-b from-transparent via-brass/40 to-transparent" />
      </div>

      {/* Center Auth Status Panel */}
      <div className="relative z-10 w-full max-w-md mx-4 rounded-xl border border-brass/40 bg-blueprint-ink/90 p-8 text-center backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_40px_rgba(166,124,61,0.2)] animate-fadeInScale">
        {/* Security Badge */}
        <div className="inline-flex items-center gap-2 rounded border border-olive-success/40 bg-olive-success/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-olive-success font-bold mb-4">
          <span className="h-2 w-2 rounded-full bg-olive-success animate-pulse" />
          <span>AUTHENTICATION VALIDATED</span>
        </div>

        <h2 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-chalk-line leading-tight">
          Welcome, <span className="text-brass">{userName}</span>
        </h2>
        <p className="font-mono text-xs text-chalk-line/60 mt-1 uppercase tracking-widest">
          INITIALIZING 3D SPATIAL WORKSPACE
        </p>

        {/* Verification Checklist */}
        <div className="my-6 space-y-2 text-left font-mono text-xs">
          {VERIFY_STEPS.map((step, idx) => {
            const isDone = completedSteps[idx]
            const isCurrent = activeStep === idx
            return (
              <div
                key={step}
                className={`flex items-center gap-2.5 transition-all duration-200 ${
                  isDone || isCurrent ? 'opacity-100 translate-x-0' : 'opacity-25 -translate-x-2'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isDone ? 'bg-olive-success shadow-[0_0_6px_#6E8B5C]' : isCurrent ? 'bg-brass animate-ping' : 'bg-chalk-line/20'
                  }`}
                />
                <span
                  className={`${
                    isDone ? 'text-olive-success font-semibold' : isCurrent ? 'text-chalk-line' : 'text-chalk-line/40'
                  } text-[11px]`}
                >
                  {isDone ? '✓ ' : '› '} {step}
                </span>
              </div>
            )
          })}
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-chalk-line/10 overflow-hidden relative mb-3">
          <div
            className="h-full bg-gradient-to-r from-brass via-signal-cyan to-brass transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] text-chalk-line/50 uppercase tracking-widest">
          <span className="text-brass font-bold">{progress}%</span>
          <span>SPATIAL CORE v2.4</span>
        </div>
      </div>
    </div>
  )
}
