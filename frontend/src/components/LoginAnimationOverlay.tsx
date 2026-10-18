import { useEffect, useRef, useState, useCallback, useId } from 'react'
import gsap from 'gsap'
import {
  playLoginSuccessSound,
  playStepTick,
  playWarpLaunchSound,
} from '../lib/soundEngine'
import useReducedMotion from '../hooks/useReducedMotion'
import PostLoginScene, { type PostLoginStage } from './intro/PostLoginScene'

interface LoginAnimationOverlayProps {
  userName?: string
  onComplete: () => void
}

interface VerificationStage {
  id: PostLoginStage
  label: string
  detail: string
  tickIdx: number
}

const STAGES: VerificationStage[] = [
  { id: 'CONVERGE', label: 'Cryptographic Auth Token Verified', detail: 'Converging Spatial Particle Cloud', tickIdx: 0 },
  { id: 'ASSEMBLE', label: 'Mounting Spatial Canvas Shaders', detail: 'Assembling Vector Topology Nodes', tickIdx: 1 },
  { id: 'SCAN', label: 'Synchronizing Vector Topology Mesh', detail: 'Calibrating Laser Scanner & Sentry', tickIdx: 2 },
  { id: 'WARP', label: 'Initializing Anomaly Triage Engine', detail: 'Engaging Hyperspace Projection', tickIdx: 3 },
  { id: 'HANDOFF', label: 'Workspace Calibrated — Session Ready', detail: 'Transferring to Dashboard Canvas', tickIdx: 4 },
]

function isWebGLSupported(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

export default function LoginAnimationOverlay({
  userName = 'Architect',
  onComplete,
}: LoginAnimationOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const irisRef = useRef<HTMLDivElement>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const hasStartedRef = useRef(false)
  const hasCompletedRef = useRef(false)

  const progressRef = useRef(0)
  const warpIntensityRef = useRef(0)

  const [currentStage, setCurrentStage] = useState<PostLoginStage>('CONVERGE')
  const [activeStepIndex, setActiveStepIndex] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<boolean[]>([false, false, false, false, false])
  const [displayProgress, setDisplayProgress] = useState(0)
  const [use3DFallback, setUse3DFallback] = useState(() => !isWebGLSupported())

  const reducedMotion = useReducedMotion()

  const safeComplete = useCallback(() => {
    if (hasCompletedRef.current) return
    hasCompletedRef.current = true
    if (timelineRef.current) {
      timelineRef.current.kill()
    }
    onComplete()
  }, [onComplete])

  // Escape key handler — skips intro without hijacking Space or Enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        safeComplete()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [safeComplete])

  // Master Orchestration Timeline
  useEffect(() => {
    // prefers-reduced-motion: skip animation immediately
    if (reducedMotion) {
      setDisplayProgress(100)
      setCompletedSteps([true, true, true, true, true])
      safeComplete()
      return
    }

    // StrictMode double-mount protection: ensure audio & timeline start exactly once
    if (hasStartedRef.current) return
    hasStartedRef.current = true

    // Audio chime on initiation
    playLoginSuccessSound()

    const animState = {
      progress: 0,
      warp: 0,
    }

    const tl = gsap.timeline({
      paused: false,
      onComplete: () => {
        safeComplete()
      },
    })
    timelineRef.current = tl

    // Stage 1: CONVERGE (600ms, power2.out)
    tl.addLabel('CONVERGE')
    tl.call(() => {
      setCurrentStage('CONVERGE')
      setActiveStepIndex(0)
      setCompletedSteps([true, false, false, false, false])
      playStepTick(0)
    })
    tl.to(animState, {
      progress: 0.25,
      duration: 0.6,
      ease: 'power2.out',
      onUpdate: () => {
        progressRef.current = animState.progress
        setDisplayProgress(Math.round(animState.progress * 100))
      },
    })

    // Stage 2: ASSEMBLE (700ms, power2.out)
    tl.addLabel('ASSEMBLE')
    tl.call(() => {
      setCurrentStage('ASSEMBLE')
      setActiveStepIndex(1)
      setCompletedSteps([true, true, false, false, false])
      playStepTick(1)
    })
    tl.to(animState, {
      progress: 0.55,
      duration: 0.7,
      ease: 'power2.out',
      onUpdate: () => {
        progressRef.current = animState.progress
        setDisplayProgress(Math.round(animState.progress * 100))
      },
    })

    // Stage 3: SCAN (600ms, power2.out)
    tl.addLabel('SCAN')
    tl.call(() => {
      setCurrentStage('SCAN')
      setActiveStepIndex(2)
      setCompletedSteps([true, true, true, false, false])
      playStepTick(2)
    })
    tl.to(animState, {
      progress: 0.8,
      duration: 0.6,
      ease: 'power2.out',
      onUpdate: () => {
        progressRef.current = animState.progress
        setDisplayProgress(Math.round(animState.progress * 100))
      },
    })

    // Stage 4: WARP (800ms, expo.out)
    tl.addLabel('WARP')
    tl.call(() => {
      setCurrentStage('WARP')
      setActiveStepIndex(3)
      setCompletedSteps([true, true, true, true, false])
      playWarpLaunchSound()
      playStepTick(3)
    })
    tl.to(animState, {
      progress: 0.98,
      warp: 1.0,
      duration: 0.8,
      ease: 'expo.out',
      onUpdate: () => {
        progressRef.current = animState.progress
        warpIntensityRef.current = animState.warp
        setDisplayProgress(Math.round(animState.progress * 100))
      },
    })

    // Stage 5: HANDOFF & Iris Transition (400ms, power2.out)
    tl.addLabel('HANDOFF')
    tl.call(() => {
      setCurrentStage('HANDOFF')
      setActiveStepIndex(4)
      setCompletedSteps([true, true, true, true, true])
      playStepTick(4)
    })
    if (irisRef.current) {
      tl.to(
        irisRef.current,
        {
          opacity: 1,
          scale: 1.2,
          duration: 0.4,
          ease: 'power2.out',
        },
        'HANDOFF'
      )
    }
    if (containerRef.current) {
      tl.to(
        containerRef.current,
        {
          opacity: 0,
          duration: 0.35,
          ease: 'power2.out',
        },
        'HANDOFF+=0.1'
      )
    }

    return () => {
      tl.kill()
    }
  }, [reducedMotion, safeComplete])

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Post-Login Spatial Workspace Calibration"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-blueprint-ink select-none overflow-hidden"
    >
      {/* 3D React Three Fiber Cinematic Post-Login Scene */}
      {!use3DFallback && !reducedMotion && (
        <PostLoginScene
          stage={currentStage}
          progressRef={progressRef}
          warpIntensityRef={warpIntensityRef}
          onContextLost={() => setUse3DFallback(true)}
        />
      )}

      {/* Atmospheric Radial Vignette */}
      <div className="absolute inset-0 bg-radial from-transparent via-blueprint-ink/40 to-blueprint-ink pointer-events-none" />

      {/* Skip Button (visible and accessible) */}
      <div className="absolute top-6 right-6 z-30">
        <button
          type="button"
          onClick={safeComplete}
          className="rounded border border-chalk-line/20 bg-blueprint-ink/80 px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest text-chalk-line/70 hover:text-brass hover:border-brass/50 transition-colors focus:outline-none focus:ring-1 focus:ring-brass"
          aria-label="Skip initialization intro"
        >
          Skip Intro <span className="opacity-50 ml-1">[Esc]</span>
        </button>
      </div>

      {/* Screen Reader Live Announcement */}
      <div className="sr-only" aria-live="polite">
        {STAGES[activeStepIndex]?.detail || 'Initializing Workspace'}
      </div>

      {/* Central Blueprint HUD Status Panel */}
      <div className="relative z-20 w-full max-w-md mx-4 rounded-xl border border-brass/40 bg-blueprint-ink/90 p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_40px_rgba(166,124,61,0.2)] backdrop-blur-sm">
        {/* Security Badge */}
        <div className="inline-flex items-center gap-2 rounded border border-olive-success/40 bg-olive-success/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-olive-success font-bold mb-4">
          <span className="h-2 w-2 rounded-full bg-olive-success animate-pulse" />
          <span>SESSION AUTHENTICATED</span>
        </div>

        <h2 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-chalk-line leading-tight">
          Welcome, <span className="text-brass">{userName}</span>
        </h2>
        <p className="font-mono text-xs text-chalk-line/60 mt-1 uppercase tracking-widest">
          {STAGES[activeStepIndex]?.detail}
        </p>

        {/* Verification Checklist */}
        <div className="my-6 space-y-2 text-left font-mono text-xs">
          {STAGES.map((step, idx) => {
            const isDone = completedSteps[idx]
            const isCurrent = activeStepIndex === idx
            return (
              <div
                key={step.id}
                className={`flex items-center gap-2.5 transition-all duration-200 ${
                  isDone || isCurrent ? 'opacity-100 translate-x-0' : 'opacity-25 -translate-x-2'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isDone
                      ? 'bg-olive-success shadow-[0_0_6px_#6E8B5C]'
                      : isCurrent
                      ? 'bg-brass animate-ping'
                      : 'bg-chalk-line/20'
                  }`}
                />
                <span
                  className={`${
                    isDone ? 'text-olive-success font-semibold' : isCurrent ? 'text-chalk-line font-medium' : 'text-chalk-line/40'
                  } text-[11px]`}
                >
                  {isDone ? '✓ ' : '› '} {step.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-chalk-line/10 overflow-hidden relative mb-3">
          <div
            className="h-full bg-brass transition-all duration-75"
            style={{ width: `${displayProgress}%` }}
          />
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] text-chalk-line/50 uppercase tracking-widest">
          <span className="text-brass font-bold">{displayProgress}%</span>
          <span>CALIBRATING v2.5</span>
        </div>
      </div>

      {/* Iris / Warp Push-Through Transition Shield */}
      <div
        ref={irisRef}
        className="pointer-events-none absolute inset-0 z-40 opacity-0 bg-blueprint-ink"
        style={{
          background: 'radial-gradient(circle at center, #0E2238 0%, #060E18 100%)',
        }}
      />
    </div>
  )
}
