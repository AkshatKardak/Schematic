import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Scene, Stage, StageConfig } from '../lib/types'
import InlinePulse from '../components/Spinner'
import ViewerFeedbackModal from '../components/ViewerFeedbackModal'
import CanvasErrorBoundary from '../components/CanvasErrorBoundary'
import useReducedMotion from '../hooks/useReducedMotion'

gsap.registerPlugin(ScrollTrigger)

type PresentableStage = Pick<Stage, 'id' | 'title' | 'description'> | StageConfig

function getStageId(stage: PresentableStage): string | null {
  return 'id' in stage ? stage.id : null
}

function StageScene({ stageCount, activeIdx }: { stageCount: number; activeIdx: number }) {
  const positions = useMemo(() => {
    const spacing = 2.2
    return Array.from({ length: stageCount }, (_, index): [number, number, number] => [
      index * spacing - ((stageCount - 1) * spacing) / 2, 0, 0,
    ])
  }, [stageCount])

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, stageCount * 1.8 + 3], fov: 50 }}
      gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
    >
      {positions.map((position, index) => (
        <mesh key={index} position={position}>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          <meshBasicMaterial color={index === activeIdx ? '#4CB8C4' : index < activeIdx ? '#A67C3D' : '#30465C'} wireframe />
        </mesh>
      ))}
      {positions.slice(1).map((position, index) => (
        <Line key={index} points={[positions[index], position]} color={index < activeIdx ? '#A67C3D' : '#30465C'} lineWidth={1.2} transparent opacity={0.7} />
      ))}
    </Canvas>
  )
}

export default function Viewer() {
  const { shareSlug } = useParams<{ shareSlug: string }>()
  const containerRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const hasLoggedComplete = useRef(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const reducedMotion = useReducedMotion()

  const { data: scene, isLoading } = useQuery<Scene>({
    queryKey: ['public-scene', shareSlug],
    queryFn: () => fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'}/public/scenes/${shareSlug}`).then((response) => response.json()),
    enabled: Boolean(shareSlug),
  })

  const stageList: PresentableStage[] = scene?.stages ?? scene?.config_json.stages ?? []

  useEffect(() => {
    if (!shareSlug) return
    fetch(
      `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'}/public/scenes/${shareSlug}/events`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event_type: 'view' }) },
    ).catch(() => undefined)
  }, [shareSlug])

  useEffect(() => {
    const container = containerRef.current
    if (!scene || !container || reducedMotion) return

    const stageTriggers = stageList.map((_, index) => ScrollTrigger.create({
      trigger: `#stage-${index}`,
      start: 'top center',
      onEnter: () => {
        setActiveIdx(index)
        if (shareSlug) {
          fetch(
            `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'}/public/scenes/${shareSlug}/events`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event_type: 'stage_reached', stage_index: index }) },
          ).catch(() => undefined)
        }
      },
    }))

    const progressTrigger = ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${self.progress})`
        if (self.progress >= 0.95 && !hasLoggedComplete.current && shareSlug) {
          hasLoggedComplete.current = true
          fetch(
            `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'}/public/scenes/${shareSlug}/events`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event_type: 'scroll_complete' }) },
          ).catch(() => undefined)
        }
      },
    })

    return () => {
      stageTriggers.forEach((trigger) => trigger.kill())
      progressTrigger.kill()
    }
  }, [reducedMotion, scene, shareSlug, stageList])

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-blueprint-ink"><InlinePulse rows={4} /></div>
  }

  if (!scene) {
    return <div className="flex min-h-screen items-center justify-center bg-blueprint-ink text-chalk-line"><p className="font-mono text-sm uppercase tracking-widest">Scene not found.</p></div>
  }

  return (
    <div ref={containerRef} className="bg-blueprint-ink text-blueprint-paper">
      <div className="fixed left-0 top-0 z-50 h-0.5 w-full origin-left bg-signal-cyan" ref={progressRef} style={{ transform: 'scaleX(0)' }} />
      <div className="sticky top-0 z-10 h-screen pointer-events-none">
        <CanvasErrorBoundary fallback={<div className="grid h-full place-items-center font-mono text-xs uppercase tracking-widest text-chalk-line/60">Viewer preview unavailable</div>}>
          <StageScene stageCount={stageList.length} activeIdx={activeIdx} />
        </CanvasErrorBoundary>
      </div>
      <div className="relative z-20 -mt-screen">
        {stageList.map((stage, index) => (
          <section key={getStageId(stage) ?? `${stage.title}-${index}`} id={`stage-${index}`} className="content-visibility-auto flex min-h-screen items-center justify-end pr-8 md:pr-24">
            <div className="max-w-sm border border-steel-border bg-blueprint-ink/95 p-6 shadow-sm">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-signal-cyan">STAGE {String(index + 1).padStart(2, '0')} / {String(stageList.length).padStart(2, '0')}</p>
              <h2 className="mb-3 font-display text-xl font-bold">{stage.title}</h2>
              <p className="font-body text-sm leading-relaxed text-chalk-line">{stage.description ?? ''}</p>
            </div>
          </section>
        ))}
      </div>
      <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-3">
        <button type="button" onClick={() => setShowFeedbackModal(true)} className="motion-pressable rounded border border-slate-700 bg-slate-800 px-4 py-2 font-mono text-xs uppercase tracking-widest text-slate-200 hover:bg-slate-700">Feedback</button>
        <a href={`/p/${shareSlug}/present`} className="motion-pressable rounded bg-brass px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-blueprint-ink hover:bg-polished-brass">Present →</a>
      </div>
      {showFeedbackModal && <ViewerFeedbackModal shareSlug={shareSlug ?? ''} stageId={stageList[activeIdx] ? getStageId(stageList[activeIdx]) : null} onClose={() => setShowFeedbackModal(false)} />}
    </div>
  )
}
