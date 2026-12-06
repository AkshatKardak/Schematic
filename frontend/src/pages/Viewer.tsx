import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Scene, Stage, StageConfig } from '../lib/types'
import InlinePulse from '../components/Spinner'
import { ChapterTransitionText } from '../components/ChapterTransitionText'
import ViewerFeedbackModal from '../components/ViewerFeedbackModal'
import CanvasErrorBoundary from '../components/CanvasErrorBoundary'
import useReducedMotion from '../hooks/useReducedMotion'
import ExportModal from '../components/ExportModal'
import XRScene from '../components/XRScene'
import GraphFlow3DScene from '../components/GraphFlow3DScene'
import { useSceneCollaboration } from '../hooks/useSceneCollaboration'
import { CursorLayer } from '../components/CursorLayer'
import { API_BASE_URL } from '../lib/api'
import { FEATURE_FLAGS } from '../lib/featureFlags'
import SoundToggle from '../components/SoundToggle'
import { playChapterChangeSound, playActionTone } from '../lib/soundEngine'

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
  const [showExportModal, setShowExportModal] = useState(false)
  const [showXRMode, setShowXRMode] = useState(false)
  const reducedMotion = useReducedMotion()
  const [isAutoPlaying, setIsAutoPlaying] = useState(() => !reducedMotion)

  const { data: scene, isLoading } = useQuery<Scene>({
    queryKey: ['public-scene', shareSlug],
    queryFn: () => fetch(`${API_BASE_URL}/public/scenes/${shareSlug}`).then((response) => response.json()),
    enabled: Boolean(shareSlug),
  })

  const stageList: PresentableStage[] = scene?.stages ?? scene?.config_json.stages ?? []

  // Real-time multi-user collaboration
  const { collaborators, collaboratorCount, sendCursor } = useSceneCollaboration(shareSlug || 'public-viewer')

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    sendCursor(e.clientX, e.clientY, 0)
  }, [sendCursor])

  const prevActiveIdxRef = useRef(0)
  useEffect(() => {
    if (prevActiveIdxRef.current !== activeIdx) {
      prevActiveIdxRef.current = activeIdx
      playChapterChangeSound()
      const stg = stageList[activeIdx] as Record<string, any> | undefined
      const act = stg?.action || stg?.camera_keyframe?.action
      if (act === 'pays' || act === 'fails' || act === 'recovers') {
        playActionTone(act)
      }
    }
  }, [activeIdx, stageList])

  useEffect(() => {
    if (!shareSlug) return
    fetch(
      `${API_BASE_URL}/public/scenes/${shareSlug}/events`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event_type: 'view' }) },
    ).catch(() => undefined)
  }, [shareSlug])

  // Emit Open Graph & Twitter Card meta tags for social previews
  useEffect(() => {
    if (!scene) return
    const title = scene.title || 'Interactive Story | Schematic'
    document.title = title

    const updateOrCreateMeta = (attr: string, key: string, content: string) => {
      let tag = document.querySelector(`meta[${attr}="${key}"]`)
      if (!tag) {
        tag = document.createElement('meta')
        tag.setAttribute(attr, key)
        document.head.appendChild(tag)
      }
      tag.setAttribute('content', content)
    }

    if (scene.og_image_url) {
      const fullUrl = scene.og_image_url.startsWith('http')
        ? scene.og_image_url
        : `${window.location.origin}${scene.og_image_url}`
      updateOrCreateMeta('property', 'og:image', fullUrl)
      updateOrCreateMeta('name', 'twitter:image', fullUrl)
      updateOrCreateMeta('name', 'twitter:card', 'summary_large_image')
    }
    updateOrCreateMeta('property', 'og:title', title)
    updateOrCreateMeta('name', 'twitter:title', title)
  }, [scene])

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
            `${API_BASE_URL}/public/scenes/${shareSlug}/events`,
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
            `${API_BASE_URL}/public/scenes/${shareSlug}/events`,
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

  // Phase G: Viewer auto-play chapter 1 -> N (off under prefers-reduced-motion; manual scroll pauses)
  useEffect(() => {
    if (reducedMotion || !isAutoPlaying || !scene || stageList.length <= 1) return

    let isAutoScrolling = false
    let autoScrollTimer: number | null = null
    const pauseOnManualScroll = () => {
      if (!isAutoScrolling) setIsAutoPlaying(false)
    }
    window.addEventListener('wheel', pauseOnManualScroll, { passive: true, once: true })
    window.addEventListener('touchstart', pauseOnManualScroll, { passive: true, once: true })
    window.addEventListener('scroll', pauseOnManualScroll, { passive: true })

    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        const next = prev + 1
        if (next >= stageList.length) {
          setIsAutoPlaying(false)
          return prev
        }
        const el = document.getElementById(`stage-${next}`)
        if (el && typeof el.scrollIntoView === 'function') {
          isAutoScrolling = true
          if (autoScrollTimer) window.clearTimeout(autoScrollTimer)
          autoScrollTimer = window.setTimeout(() => {
            isAutoScrolling = false
          }, 700)
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
        return next
      })
    }, 5500)

    return () => {
      window.clearInterval(timer)
      if (autoScrollTimer) window.clearTimeout(autoScrollTimer)
      window.removeEventListener('wheel', pauseOnManualScroll)
      window.removeEventListener('touchstart', pauseOnManualScroll)
      window.removeEventListener('scroll', pauseOnManualScroll)
    }
  }, [reducedMotion, isAutoPlaying, scene, stageList.length])

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-blueprint-ink"><InlinePulse rows={4} /></div>
  }

  if (!scene) {
    return <div className="flex min-h-screen items-center justify-center bg-blueprint-ink text-chalk-line"><p className="font-mono text-sm uppercase tracking-widest">Story not found.</p></div>
  }

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      className="relative bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink"
    >
      {/* Collaboration Live Cursor Layer */}
      <CursorLayer collaborators={collaborators} />

      <div className="fixed left-0 top-0 z-50 h-0.5 w-full origin-left bg-signal-cyan" ref={progressRef} style={{ transform: 'scaleX(0)' }} />

      {/* Top Presence & Quick Actions Bar */}
      <div className="fixed left-6 top-6 z-50 flex items-center gap-3">
        <SoundToggle showLabel={false} />
        {collaboratorCount > 1 && (
          <div className="flex items-center gap-2 rounded border border-signal-cyan/40 bg-blueprint-ink/90 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-signal-cyan shadow-lg">
            <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
            <span>{collaboratorCount} Viewers Live</span>
          </div>
        )}
      </div>

      <div className="sticky top-0 z-10 h-screen pointer-events-none">
        {/* Screen Reader Alternative */}
        <div className="sr-only" aria-live="polite">
          How it works, step by step: {stageList.length} steps.
          Steps: {stageList.map((s, i) => `0${i + 1}: ${s.title}`).join(', ')}.
        </div>
        <CanvasErrorBoundary fallback={<div className="grid h-full place-items-center font-mono text-xs uppercase tracking-widest text-chalk-line/60">Viewer preview unavailable</div>}>
          <GraphFlow3DScene stages={stageList} activeIdx={activeIdx} nodes={scene.nodes} edges={scene.edges} />
        </CanvasErrorBoundary>
      </div>

      <div className="relative z-20 -mt-[100vh] pointer-events-none">
        {stageList.map((stage, index) => (
          <section key={getStageId(stage) ?? `${stage.title}-${index}`} id={`stage-${index}`} className="content-visibility-auto flex min-h-screen items-end justify-start pb-24 sm:pb-10 pl-4 sm:pl-10 pr-4">
            <div className="pointer-events-auto max-w-xs sm:max-w-sm rounded-sm border border-steel-border bg-blueprint-ink/90 backdrop-blur-sm p-5 shadow-lg">
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-signal-cyan">STEP {String(index + 1).padStart(2, '0')} / {String(stageList.length).padStart(2, '0')}</p>
              <ChapterTransitionText
                title={stage.title}
                caption={stage.description ?? ''}
                isActive={index === activeIdx}
                reducedMotion={reducedMotion}
              />
            </div>
          </section>
        ))}
      </div>

      {/* Bottom Floating Control Dock */}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 flex flex-wrap items-center justify-end gap-2 sm:gap-3">
        {!reducedMotion && stageList.length > 1 && (
          <button
            type="button"
            data-testid="viewer-autoplay-toggle"
            onClick={() => setIsAutoPlaying((p) => !p)}
            className="motion-pressable rounded border border-signal-cyan/40 bg-blueprint-ink/90 px-3.5 py-2 font-mono text-xs uppercase tracking-widest text-signal-cyan hover:bg-signal-cyan hover:text-blueprint-ink font-semibold transition-colors shadow-lg"
          >
            {isAutoPlaying ? '⏸ Pause' : '▶ Auto-Play'}
          </button>
        )}

        {FEATURE_FLAGS.spatialInspectMode && (
          <button
            type="button"
            onClick={() => setShowXRMode(true)}
            className="motion-pressable rounded border border-brass/40 bg-blueprint-ink/90 px-3.5 py-2 font-mono text-xs uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink font-semibold transition-colors shadow-lg"
          >
            3D Inspect
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowExportModal(true)}
          className="motion-pressable rounded border border-chalk-line/30 bg-blueprint-ink/90 px-3.5 py-2 font-mono text-xs uppercase tracking-widest text-chalk-line hover:border-chalk-line hover:text-white transition-colors shadow-lg"
        >
          Download ⤓
        </button>

        <button
          type="button"
          onClick={() => setShowFeedbackModal(true)}
          className="motion-pressable rounded border border-slate-700 bg-slate-800 px-4 py-2 font-mono text-xs uppercase tracking-widest text-slate-200 hover:bg-slate-700"
        >
          Feedback
        </button>

        <a
          href={`/p/${shareSlug}/present`}
          className="motion-pressable rounded bg-brass px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-blueprint-ink hover:bg-polished-brass"
        >
          Present →
        </a>
      </div>

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <ViewerFeedbackModal
          shareSlug={shareSlug ?? ''}
          stageId={stageList[activeIdx] ? getStageId(stageList[activeIdx]) : null}
          onClose={() => setShowFeedbackModal(false)}
        />
      )}

      {/* Export PDF / PPTX Modal */}
      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        sceneId={shareSlug ?? 'scene-spec'}
        sceneTitle={scene.title ?? 'Architecture Spec'}
      />

      {/* WebXR AR/VR Preview Session */}
      {showXRMode && (
        <XRScene
          sceneConfig={{
            title: scene.title ?? 'Architecture Spec',
            nodes: [],
            edges: [],
            stages: stageList as any,
          }}
          onClose={() => setShowXRMode(false)}
        />
      )}
    </div>
  )
}
