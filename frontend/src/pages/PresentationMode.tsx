import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { api } from '../lib/api'
import type { Scene, Stage, StageConfig } from '../lib/types'
import InlinePulse from '../components/Spinner'
import CanvasErrorBoundary from '../components/CanvasErrorBoundary'

type PresentableStage = Pick<Stage, 'title' | 'description'> | StageConfig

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

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (!scene) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
      setActiveIdx((index) => Math.min(index + 1, maxStageIndex))
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      setActiveIdx(i => Math.max(i - 1, 0))
    }
    if (e.key === 'Escape') navigate(`/p/${shareSlug}`)
  }, [maxStageIndex, navigate, scene, shareSlug])

  useEffect(() => {
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [handleKey])

  if (isLoading) return (
    <div className="min-h-screen bg-blueprint-ink flex items-center justify-center">
      <InlinePulse rows={4} />
    </div>
  )

  if (!scene) return (
    <div className="min-h-screen bg-blueprint-ink text-chalk-line flex items-center justify-center">
      <p className="font-mono text-sm uppercase tracking-widest">Scene not found.</p>
    </div>
  )

  const stage = stageList[activeIdx]

  return (
    <div
      className="min-h-screen bg-blueprint-ink text-blueprint-paper flex flex-col"
      onClick={() => setActiveIdx((index) => Math.min(index + 1, maxStageIndex))}
    >
      {/* 3D scene fills the screen */}
      <div className="flex-1">
        <CanvasErrorBoundary fallback={<div className="grid h-full place-items-center font-mono text-xs uppercase tracking-widest text-chalk-line/60">Presentation preview unavailable</div>}>
          <PresentScene stageCount={stageList.length} activeIdx={activeIdx} />
        </CanvasErrorBoundary>
      </div>

      {/* Stage info overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-end p-12">
        <div className="max-w-lg">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-signal-cyan mb-3">
            {String(activeIdx + 1).padStart(2,'0')} / {String(stageList.length).padStart(2,'0')}
          </p>
          <h1 className="font-display text-4xl font-bold mb-4">{stage?.title}</h1>
          <p className="font-body text-chalk-line text-base leading-relaxed">{stage?.description ?? ''}</p>
        </div>
      </div>

      {/* Navigation hint */}
      <div className="absolute bottom-6 right-6 pointer-events-none">
        <p className="font-mono text-[10px] uppercase tracking-widest text-steel-border">
          ← → to navigate · ESC to exit
        </p>
      </div>
    </div>
  )
}
