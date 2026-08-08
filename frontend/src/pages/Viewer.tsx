import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { api } from '../lib/api'
import type { Scene } from '../lib/types'
import InlinePulse from '../components/Spinner'

gsap.registerPlugin(ScrollTrigger)

function StageScene({ stages, activeIdx }: { stages: any; activeIdx: number }) {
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

export default function Viewer() {
  const { shareSlug } = useParams<{ shareSlug: string }>()
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [scrollPct, setScrollPct] = useState(0)

  const { data: scene, isLoading } = useQuery<Scene>({
    queryKey: ['public-scene', shareSlug],
    queryFn: () =>
      fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'}/public/scenes/${shareSlug}`)
        .then(r => r.json()),
    enabled: !!shareSlug,
  })

  // log view event
  useEffect(() => {
    if (!shareSlug) return
    fetch(
      `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'}/public/scenes/${shareSlug}/events`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event_type: 'view' }) }
    ).catch(() => {})
  }, [shareSlug])

  const hasLoggedComplete = useRef(false)

  useEffect(() => {
    if (!scene || !containerRef.current) return
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const stageList = scene?.stages || (scene?.config_json?.stages as any[]) || []
    const triggers = stageList.map((_: any, i: number) => (
      ScrollTrigger.create({
        trigger: `#stage-${i}`,
        start: 'top center',
        onEnter: () => {
          setActiveIdx(i)
          if (shareSlug) {
            fetch(
              `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'}/public/scenes/${shareSlug}/events`,
              { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event_type: 'stage_reached', stage_index: i }) }
            ).catch(() => {})
          }
        },
      })
    ))

    const scrollTrigger = ScrollTrigger.create({
      trigger: containerRef.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: self => {
        setScrollPct(self.progress * 100)
        if (self.progress >= 0.95 && !hasLoggedComplete.current && shareSlug) {
          hasLoggedComplete.current = true
          fetch(
            `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'}/public/scenes/${shareSlug}/events`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event_type: 'scroll_complete' }) }
          ).catch(() => {})
        }
      },
    })

    return () => {
      triggers.forEach((t: any) => t.kill())
      scrollTrigger.kill()
    }
  }, [scene, shareSlug])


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

  const stageList = scene.stages || (scene.config_json?.stages as any[]) || []

  return (
    <div ref={containerRef} className="bg-blueprint-ink text-blueprint-paper">
      {/* Progress line */}
      <div
        className="fixed top-0 left-0 h-0.5 bg-signal-cyan z-50 transition-all"
        style={{ width: `${scrollPct}%` }}
      />

      {/* Sticky 3D canvas */}
      <div className="sticky top-0 h-screen pointer-events-none z-10">
        <StageScene stages={stageList} activeIdx={activeIdx} />
      </div>

      {/* Scrollable stage cards */}
      <div className="relative z-20 -mt-screen">
        {stageList.map((stage: any, i: number) => (
          <section
            key={stage.id}
            id={`stage-${i}`}
            className="min-h-screen flex items-center justify-end pr-8 md:pr-24"
          >
            <div className="max-w-sm bg-blueprint-ink/80 border border-steel-border rounded-lg p-6 backdrop-blur-sm">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-signal-cyan mb-2">
                STAGE {String(i + 1).padStart(2, '0')} / {String(stageList.length).padStart(2, '0')}
              </p>
              <h2 className="font-display text-xl font-bold mb-3">{stage.title}</h2>
              <p className="font-body text-sm text-chalk-line leading-relaxed">{stage.description}</p>
            </div>
          </section>
        ))}
      </div>

      {/* Presentation mode link */}
      <div className="fixed bottom-6 right-6 z-50">
        <a
          href={`/p/${shareSlug}/present`}
          className="font-mono text-xs uppercase tracking-widest px-4 py-2 bg-brass hover:bg-polished-brass text-blueprint-ink rounded transition-colors"
        >
          Present →
        </a>
      </div>
    </div>
  )
}
