import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useState, useEffect, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { api } from '../lib/api'
import type { Scene } from '../lib/types'
import InlinePulse from '../components/Spinner'

function PresentScene({ stages, activeIdx }: { stages: any; activeIdx: number }) {
  const count = Array.isArray(stages) ? stages.length : 0
  const spacing = 2.2
  const positions: [number,number,number][] = Array.from({ length: count }, (_, i) => [
    i * spacing - ((count - 1) * spacing) / 2, 0, 0,
  ])
  return (
    <Canvas camera={{ position: [0, 0, count * 1.8 + 3], fov: 50 }} gl={{ alpha: true }}>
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

  const stageList = scene?.stages || (scene?.config_json?.stages as any[]) || []

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (!scene) return
    const list = scene?.stages || (scene?.config_json?.stages as any[]) || []
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
      setActiveIdx(i => Math.min(i + 1, list.length - 1))
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      setActiveIdx(i => Math.max(i - 1, 0))
    }
    if (e.key === 'Escape') navigate(`/p/${shareSlug}`)
  }, [scene, shareSlug, navigate])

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
      onClick={() => setActiveIdx(i => Math.min(i + 1, stageList.length - 1))}
    >
      {/* 3D scene fills the screen */}
      <div className="flex-1">
        <PresentScene stages={stageList} activeIdx={activeIdx} />
      </div>

      {/* Stage info overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-end p-12">
        <div className="max-w-lg">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-signal-cyan mb-3">
            {String(activeIdx + 1).padStart(2,'0')} / {String(stageList.length).padStart(2,'0')}
          </p>
          <h1 className="font-display text-4xl font-bold mb-4">{stage?.title}</h1>
          <p className="font-body text-chalk-line text-base leading-relaxed">{stage?.description}</p>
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
