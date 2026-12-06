import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { api, API_BASE_URL } from '../lib/api'
import type { Scene, Stage, StageConfig } from '../lib/types'
import InlinePulse from '../components/Spinner'
import CanvasErrorBoundary from '../components/CanvasErrorBoundary'
import GraphFlow3DScene from '../components/GraphFlow3DScene'
import { ChapterTransitionText } from '../components/ChapterTransitionText'
import useReducedMotion from '../hooks/useReducedMotion'
import SoundToggle from '../components/SoundToggle'
import { playChapterChangeSound } from '../lib/soundEngine'
import { Mic, Volume2, VolumeX, Eye, EyeOff, Play, Pause, ChevronRight } from 'lucide-react'

type PresentableStage = Stage | (StageConfig & { presenter_notes?: string; narration_asset_id?: string | null })

function PresentScene({ stageCount, activeIdx }: { stageCount: number; activeIdx: number }) {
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
      {positions.map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          <meshBasicMaterial
            color={i === activeIdx ? '#4CB8C4' : i < activeIdx ? '#A67C3D' : '#30465C'}
            wireframe
          />
        </mesh>
      ))}
      {positions.slice(1).map((pos, i) => (
        <Line
          key={i}
          points={[positions[i], pos]}
          color={i < activeIdx ? '#A67C3D' : '#30465C'}
          lineWidth={1.2}
          transparent
          opacity={0.7}
        />
      ))}
    </Canvas>
  )
}

export default function PresentationMode() {
  const { shareSlug } = useParams<{ shareSlug: string }>()
  const navigate = useNavigate()
  const [activeIdx, setActiveIdx] = useState(0)
  const [showPresenterNotes, setShowPresenterNotes] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const reducedMotion = useReducedMotion()
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const { data: scene, isLoading } = useQuery<Scene>({
    queryKey: ['public-scene', shareSlug],
    queryFn: async () => {
      const res = await api.get(`/public/scenes/${shareSlug}`)
      return res.data
    },
    enabled: !!shareSlug,
  })

  const stageList: PresentableStage[] = scene?.stages ?? scene?.config_json.stages ?? []
  const maxStageIndex = Math.max(0, stageList.length - 1)
  const currentStage = stageList[activeIdx]
  const nextStage = activeIdx < maxStageIndex ? stageList[activeIdx + 1] : null

  const prevActiveIdxRef = useRef(0)
  useEffect(() => {
    if (prevActiveIdxRef.current !== activeIdx) {
      prevActiveIdxRef.current = activeIdx
      playChapterChangeSound()
    }
  }, [activeIdx])

  // Play narration audio for stage if available
  useEffect(() => {
    if (!currentStage?.narration_asset_id || !shareSlug || !audioRef.current) {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
      }
      setIsPlayingAudio(false)
      return
    }

    const audioUrl = `${API_BASE_URL}/public/scenes/${shareSlug}/stages/${activeIdx}/audio`
    audioRef.current.src = audioUrl
    audioRef.current.muted = isMuted
    audioRef.current
      .play()
      .then(() => setIsPlayingAudio(true))
      .catch(() => setIsPlayingAudio(false))
  }, [activeIdx, currentStage, shareSlug, isMuted])

  const toggleAudio = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!audioRef.current) return
    if (isPlayingAudio) {
      audioRef.current.pause()
      setIsPlayingAudio(false)
    } else {
      audioRef.current.play().then(() => setIsPlayingAudio(true)).catch(() => undefined)
    }
  }

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsMuted((prev) => {
      if (audioRef.current) audioRef.current.muted = !prev
      return !prev
    })
  }

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (!scene) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
        setActiveIdx((index) => Math.min(index + 1, maxStageIndex))
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        setActiveIdx((i) => Math.max(i - 1, 0))
      }
      if (e.key === 'p' || e.key === 'P') {
        setShowPresenterNotes((prev) => !prev)
      }
      if (e.key === 'Escape') navigate(`/p/${shareSlug}`)
    },
    [maxStageIndex, navigate, scene, shareSlug]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [handleKey])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-blueprint-ink flex items-center justify-center">
        <InlinePulse rows={4} />
      </div>
    )
  }

  if (!scene) {
    return (
      <div className="min-h-screen bg-blueprint-ink text-chalk-line flex items-center justify-center">
        <p className="font-mono text-sm uppercase tracking-widest">Scene not found.</p>
      </div>
    )
  }

  return (
    <div
      className="min-h-screen bg-blueprint-ink text-blueprint-paper flex flex-col relative overflow-hidden select-none"
      onClick={() => setActiveIdx((index) => Math.min(index + 1, maxStageIndex))}
    >
      {/* Hidden Audio Element for narration */}
      <audio
        ref={audioRef}
        onEnded={() => setIsPlayingAudio(false)}
        onError={() => setIsPlayingAudio(false)}
      />

      {/* 3D Scene Viewport */}
      <div className="flex-1">
        <CanvasErrorBoundary
          fallback={
            <div className="grid h-full place-items-center font-mono text-xs uppercase tracking-widest text-chalk-line/60">
              Presentation preview unavailable
            </div>
          }
        >
          <GraphFlow3DScene stages={stageList} activeIdx={activeIdx} onSelectStage={(idx) => setActiveIdx(idx)} />
        </CanvasErrorBoundary>
      </div>

      {/* Audience Stage Info Overlay (Bottom Left) */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-end p-8 md:p-14">
        <div className="max-w-xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-signal-cyan font-bold mb-3 flex items-center gap-2">
            <span>{String(activeIdx + 1).padStart(2, '0')} / {String(stageList.length).padStart(2, '0')}</span>
            <span className="text-chalk-line/30">|</span>
            <span className="text-chalk-line/70">{scene.title || 'SYSTEM TOPOLOGY'}</span>
          </p>
          <ChapterTransitionText
            title={currentStage?.title || ''}
            caption={currentStage?.description ?? ''}
            isActive={true}
            reducedMotion={reducedMotion}
            titleClassName="font-display text-3xl md:text-5xl font-bold mb-4 tracking-tight leading-tight"
            captionClassName="font-body text-chalk-line text-sm md:text-base leading-relaxed max-w-lg"
          />
        </div>
      </div>

      {/* Top Header & Presenter Controls */}
      <div className="absolute top-6 right-6 flex items-center gap-3 z-30" onClick={(e) => e.stopPropagation()}>
        <SoundToggle showLabel={false} />
        {/* Narration indicator & control */}
        {currentStage?.narration_asset_id && (
          <div
            className="flex items-center gap-2 bg-[#081524]/90 border border-signal-cyan/30 rounded px-3 py-1.5 backdrop-blur-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={toggleAudio}
              className="text-signal-cyan hover:text-cyan-300 transition-colors"
              title={isPlayingAudio ? 'Pause Narration' : 'Play Narration'}
            >
              {isPlayingAudio ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={toggleMute}
              className="text-chalk-line/60 hover:text-chalk-line transition-colors"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-oxide-red" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <span className="font-mono text-[10px] text-signal-cyan font-semibold">
              {isPlayingAudio ? 'PLAYING NARRATION' : 'NARRATION PAUSED'}
            </span>
          </div>
        )}

        {/* Presenter Notes Toggle Button */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            setShowPresenterNotes((prev) => !prev)
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs uppercase tracking-wider font-bold transition-all border ${
            showPresenterNotes
              ? 'bg-brass text-blueprint-ink border-brass shadow-lg'
              : 'bg-[#081524]/80 text-brass border-brass/40 hover:bg-brass/20'
          }`}
          title="Toggle Presenter Notes Console (Keyboard shortcut: P)"
        >
          <Mic className="w-3.5 h-3.5" />
          <span>{showPresenterNotes ? 'Hide Notes (P)' : 'Presenter Notes (P)'}</span>
        </button>
      </div>

      {/* Presenter Console Drawer (Top Right Overlay) */}
      {showPresenterNotes && (
        <div
          className="absolute top-20 right-6 w-96 max-h-[80vh] bg-blueprint-ink/95 border border-brass/60 rounded-sm shadow-2xl p-5 z-40 flex flex-col justify-between backdrop-blur-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div>
            <div className="flex items-center justify-between border-b border-chalk-line/15 pb-2.5 mb-3">
              <div className="flex items-center gap-2 text-brass font-mono text-xs font-bold uppercase tracking-wider">
                <Mic className="w-4 h-4" />
                <span>PRESENTER CONSOLE // STAGE 0{activeIdx + 1}</span>
              </div>
              <span className="font-mono text-[9px] bg-brass/20 text-brass border border-brass/40 px-1.5 py-0.5 rounded">
                AUDIENCE HIDDEN
              </span>
            </div>

            {/* Talking Points & Notes */}
            <div className="mb-4">
              <p className="font-mono text-[10px] uppercase text-chalk-line/50 mb-1 font-semibold">
                SPEAKER SCRIPT &amp; TALKING POINTS:
              </p>
              <div className="bg-black/40 border border-chalk-line/15 rounded p-3 text-xs font-mono text-chalk-line/90 leading-relaxed max-h-48 overflow-y-auto">
                {currentStage?.presenter_notes ? (
                  currentStage.presenter_notes
                ) : (
                  <span className="text-chalk-line/40 italic">
                    No private speaker notes written for this stage. Add them in the Scene Builder stage editor.
                  </span>
                )}
              </div>
            </div>

            {/* Next Stage Preview */}
            {nextStage && (
              <div className="bg-chalk-line/[0.04] border border-chalk-line/10 rounded p-2.5">
                <p className="font-mono text-[9px] uppercase text-signal-cyan font-bold flex items-center gap-1 mb-1">
                  <ChevronRight className="w-3 h-3" />
                  <span>UPCOMING NEXT (STAGE 0{activeIdx + 2}):</span>
                </p>
                <p className="font-display font-semibold text-xs text-blueprint-paper">
                  {nextStage.title}
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-chalk-line/15 flex items-center justify-between text-[10px] font-mono text-chalk-line/50">
            <span>PRESS [P] TO TOGGLE</span>
            <span>ESC TO EXIT</span>
          </div>
        </div>
      )}

      {/* Navigation hints (Bottom Right) */}
      <div className="absolute bottom-6 right-6 pointer-events-none">
        <p className="font-mono text-[10px] uppercase tracking-widest text-steel-border">
          ← → to navigate · P for presenter view · ESC to exit
        </p>
      </div>
    </div>
  )
}
