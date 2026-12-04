import { lazy, Suspense, useEffect, useRef, useState, useCallback, useId } from 'react'
import gsap from 'gsap'
import {
  playLoginSuccessSound,
  playStepTick,
  playWarpLaunchSound,
} from '../lib/soundEngine'
import useReducedMotion from '../hooks/useReducedMotion'
import type { PostLoginStage } from './intro/PostLoginScene'

const PostLoginScene = lazy(() => import('./intro/PostLoginScene'))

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
  const hasCompletedRef = useRef(false)
  const audioPlayedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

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
      timelineRef.current = null
    }
    onCompleteRef.current?.()
  }, [])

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

    // Audio chime on initiation (play once)
    if (!audioPlayedRef.current) {
      audioPlayedRef.current = true
      playLoginSuccessSound()
    }

    // Safety fallback timer: ensure the user is never stuck if GSAP stalls in inactive tabs
    const safetyTimer = window.setTimeout(() => {
      safeComplete()
    }, 4500)

    const animState = {
      progress: 0,
      warp: 0,
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        paused: false,
        onComplete: () => {
          window.clearTimeout(safetyTimer)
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
    }, containerRef)

    return () => {
      window.clearTimeout(safetyTimer)
      ctx.revert()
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
        <Suspense fallback={null}>
          <PostLoginScene
            stage={currentStage}
            progressRef={progressRef}
            warpIntensityRef={warpIntensityRef}
            onContextLost={() => setUse3DFallback(true)}
          />
        </Suspense>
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
      <div className="relative z-20 w-full max-w-md mx-4 rounded-xl border border-brass/40 bg-blueprint-ink/90 p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_40px_rgba(166,124,61,0.2)] backdrop-blur-sm overflow-hidden">
        {/* CAD Corner Crosshairs */}
        <span className="absolute top-1.5 left-2 font-mono text-[10px] text-brass/60 select-none">+</span>
        <span className="absolute top-1.5 right-2 font-mono text-[10px] text-brass/60 select-none">+</span>
        <span className="absolute bottom-1.5 left-2 font-mono text-[10px] text-brass/60 select-none">+</span>
        <span className="absolute bottom-1.5 right-2 font-mono text-[10px] text-brass/60 select-none">+</span>

        {/* Dynamic Laser Scanning Light Beam */}
        <div
          className="pointer-events-none absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-signal-cyan/10 to-transparent transition-all duration-500 ease-out"
          style={{
            top: `${15 + (activeStepIndex / 4) * 65}%`,
          }}
        />

        {/* Security Badge */}
        <div className="inline-flex items-center gap-2 rounded border border-olive-success/40 bg-olive-success/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-olive-success font-bold mb-4 shadow-[0_0_15px_rgba(110,139,92,0.25)]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-olive-success opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-olive-success" />
          </span>
          <span>SESSION AUTHENTICATED</span>
        </div>

        <h2 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-chalk-line leading-tight">
          Welcome, <span className="text-brass">{userName}</span>
        </h2>
        <p className="font-mono text-xs text-signal-cyan mt-1 uppercase tracking-widest font-medium transition-all duration-300">
          {STAGES[activeStepIndex]?.detail}
        </p>

        {/* Verification Checklist */}
        <div className="my-6 space-y-2.5 text-left font-mono text-xs relative z-10">
          {STAGES.map((step, idx) => {
            const isDone = completedSteps[idx]
            const isCurrent = activeStepIndex === idx
            return (
              <div
                key={step.id}
                className={`flex items-center gap-3 transition-all duration-300 ${
                  isDone
                    ? 'opacity-100 translate-x-0'
                    : isCurrent
                    ? 'opacity-100 translate-x-1'
                    : 'opacity-30 translate-x-0'
                }`}
              >
                <div className="w-4 h-4 flex items-center justify-center shrink-0">
                  {isDone ? (
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-olive-success/20 text-olive-success text-[10px] font-bold border border-olive-success/50 shadow-[0_0_8px_rgba(110,139,92,0.6)]">
                      ✓
                    </span>
                  ) : isCurrent ? (
                    <span className="relative flex h-3 w-3 items-center justify-center">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brass opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-brass" />
                    </span>
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-chalk-line/20" />
                  )}
                </div>

                <div className="flex-1 flex items-center">
                  <span
                    className={`${
                      isDone
                        ? 'text-olive-success font-semibold'
                        : isCurrent
                        ? 'text-chalk-line font-bold'
                        : 'text-chalk-line/40'
                    } text-[11px] transition-colors duration-200`}
                  >
                    {step.label}
                  </span>
                  {isCurrent && (
                    <span className="inline-block w-1.5 h-3 bg-brass ml-1.5 animate-pulse" />
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Progress Bar Track */}
        <div className="relative h-2 w-full rounded-full bg-chalk-line/10 overflow-hidden mb-3 border border-chalk-line/15">
          <div
            className="h-full bg-gradient-to-r from-brass via-polished-brass to-signal-cyan transition-all duration-100 relative"
            style={{ width: `${Math.max(displayProgress, 2)}%` }}
          >
            {/* Glowing leading pip */}
            <span className="absolute right-0 top-0 bottom-0 w-2 bg-white shadow-[0_0_12px_#4CB8C4] animate-pulse" />
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] text-chalk-line/50 uppercase tracking-widest">
          <span className="text-brass font-bold">{displayProgress}%</span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
            CALIBRATING v2.5
          </span>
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
