import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta } from '../lib/motion'

type VectorTuple = [number, number, number]

interface HeroCanvasProps {
  assembled?: boolean
  reducedMotion?: boolean
}

// 8–10 wireframe icosahedron nodes scattered in 3D, z from −3 to +2.5, varied
const SCATTERED: readonly VectorTuple[] = [
  [-5.5, 2.8, -3.0],
  [-3.2, -2.4, -1.5],
  [-6.0, -0.5, 1.0],
  [0.0, 3.2, -2.0],
  [2.5, 1.0, 1.5],
  [5.8, 2.2, -1.0],
  [4.0, -2.8, 0.5],
  [0.5, -3.0, 2.0],
  [-1.5, 0.0, 2.5],
  [6.5, -0.5, -2.0],
]

// Pipeline formation target coordinates (Node cap: 10)
const ASSEMBLED: readonly VectorTuple[] = [
  [-6.0, 0.0, 0.0],
  [-4.0, 1.2, 0.5],
  [-2.0, 0.0, 0.0],
  [0.0, 1.2, -0.5],
  [0.0, -1.2, 0.5],
  [2.0, 0.0, 0.0],
  [4.0, 1.2, -0.5],
  [4.0, -1.2, 0.5],
  [6.0, 0.0, 0.0],
  [3.0, 0.0, 0.0],
]

const EDGES: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5], [5, 6], [5, 7], [6, 8], [7, 8], [9, 5], [9, 6],
]

const NODE_AXES = [
  new THREE.Vector3(1, 0.4, 0.2).normalize(),
  new THREE.Vector3(0.2, 1, 0.5).normalize(),
  new THREE.Vector3(0.6, 0.3, 1).normalize(),
  new THREE.Vector3(1, 0.2, 0.6).normalize(),
  new THREE.Vector3(0.3, 1, 0.7).normalize(),
  new THREE.Vector3(0.8, 0.5, 0.1).normalize(),
  new THREE.Vector3(0.1, 0.7, 1).normalize(),
  new THREE.Vector3(0.7, 0.1, 0.9).normalize(),
  new THREE.Vector3(0.5, 1, 0.3).normalize(),
  new THREE.Vector3(1, 0.6, 0.3).normalize(),
] as const

const NODE_SPEEDS = [0.34, 0.38, 0.3, 0.36, 0.32, 0.4, 0.31, 0.35, 0.33, 0.37] as const

function useNarrowScreen(maxWidth = 767): boolean {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth <= maxWidth)

  useEffect(() => {
    const media = window.matchMedia(`(max-width: ${maxWidth}px)`)
    const update = () => setNarrow(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [maxWidth])

  return narrow
}

function useViewportActivity(containerRef: RefObject<HTMLDivElement | null>, disabled: boolean): boolean {
  const [active, setActive] = useState(!disabled)

  useEffect(() => {
    if (disabled) {
      setActive(false)
      return
    }

    const element = containerRef.current
    if (!element) return
    let inViewport = true
    const update = () => setActive(inViewport && document.visibilityState === 'visible')
    const observer = new IntersectionObserver((entries) => {
      inViewport = entries[0]?.isIntersecting ?? false
      update()
    }, { threshold: 0.12, rootMargin: '0px 0px -10% 0px' })
    const onVisibilityChange = () => update()

    observer.observe(element)
    document.addEventListener('visibilitychange', onVisibilityChange)
    update()
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [containerRef, disabled])

  return active
}

function HeroScene({
  assembled,
  active,
  reducedMotion,
}: {
  assembled: boolean
  active: boolean
  reducedMotion: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)
  const nodeRefs = useRef<(THREE.Mesh | null)[]>([])

  const geometry = useMemo(() => new THREE.IcosahedronGeometry(0.18, 0), [])
  const nodeMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#c9d6e3', wireframe: true }), [])

  // Individual buffer geometries for each edge so each can be drawn/animated independently
  const edgeGeometries = useMemo(() => {
    return EDGES.map(([from, to]) => {
      const p1 = new THREE.Vector3(...(reducedMotion ? ASSEMBLED[from] : SCATTERED[from]))
      const p2 = new THREE.Vector3(...(reducedMotion ? ASSEMBLED[to] : SCATTERED[to]))
      return new THREE.BufferGeometry().setFromPoints([p1, p2])
    })
  }, [reducedMotion])

  const edgeMaterials = useMemo(() => {
    return EDGES.map(() => {
      return new THREE.LineBasicMaterial({
        color: new THREE.Color('#A67C3D'),
        transparent: true,
        opacity: reducedMotion ? 0.85 : 0,
      })
    })
  }, [reducedMotion])

  const edgeLines = useMemo(() => {
    return edgeGeometries.map((geo, idx) => new THREE.Line(geo, edgeMaterials[idx]))
  }, [edgeGeometries, edgeMaterials])

  useEffect(() => {
    return () => {
      geometry.dispose()
      nodeMaterial.dispose()
      edgeGeometries.forEach((g) => g.dispose())
      edgeMaterials.forEach((m) => m.dispose())
    }
  }, [edgeGeometries, edgeMaterials, geometry, nodeMaterial])

  useEffect(() => {
    const nodes = nodeRefs.current.filter((node): node is THREE.Mesh => node !== null)

    const updateEdgeGeometries = (positions: readonly VectorTuple[]) => {
      edgeGeometries.forEach((geo, idx) => {
        const [from, to] = EDGES[idx]
        const p1 = new THREE.Vector3(...positions[from])
        const p2 = new THREE.Vector3(...positions[to])
        geo.setFromPoints([p1, p2])
      })
    }

    if (reducedMotion) {
      // prefers-reduced-motion: render final state immediately with zero animation
      nodes.forEach((node, index) => node.position.fromArray(ASSEMBLED[index]))
      updateEdgeGeometries(ASSEMBLED)
      edgeMaterials.forEach((m) => {
        m.opacity = 0.85
        m.color.set('#A67C3D')
      })
      return
    }

    if (!assembled) {
      nodes.forEach((node, index) => node.position.fromArray(SCATTERED[index]))
      updateEdgeGeometries(SCATTERED)
      edgeMaterials.forEach((m) => {
        m.opacity = 0
      })
      return
    }

    // Assembly Animation:
    // 1. Nodes converge to pipeline formation
    // 2. Brass edges draw in staggered ~180ms apart
    // 3. Final edge flashes signal-cyan for 220ms then settles to brass
    const context = gsap.context(() => {
      const timeline = gsap.timeline()

      // Nodes converge to pipeline formation (duration 800ms, power2.out)
      nodes.forEach((node, index) => {
        const [x, y, z] = ASSEMBLED[index]
        timeline.to(node.position, { x, y, z, duration: 0.8, ease: 'power2.out' }, index * 0.04)
      })

      timeline.call(() => updateEdgeGeometries(ASSEMBLED), [], 0.4)

      // Brass edges draw in staggered ~180ms (0.18s) apart
      edgeMaterials.forEach((mat, idx) => {
        timeline.to(
          mat,
          { opacity: 0.85, duration: 0.4, ease: 'power2.out' },
          0.3 + idx * 0.18
        )
      })

      // The final edge flashes signal-cyan (#4CB8C4) for 220ms then settles to brass (#A67C3D)
      const lastMat = edgeMaterials[edgeMaterials.length - 1]
      if (lastMat) {
        const flashStartTime = 0.3 + (edgeMaterials.length - 1) * 0.18 + 0.3
        timeline.to(
          lastMat.color,
          { r: 0.298, g: 0.722, b: 0.769, duration: 0.11, ease: 'power2.out' }, // signal-cyan #4CB8C4
          flashStartTime
        )
        timeline.to(
          lastMat.color,
          { r: 0.651, g: 0.486, b: 0.239, duration: 0.11, ease: 'power2.out' }, // brass #A67C3D
          flashStartTime + 0.11
        )
      }
    })

    return () => context.revert()
  }, [assembled, edgeGeometries, edgeMaterials, reducedMotion])

  // Camera is STATIC at position [0,0,10], fov 60. The scene moves, not the camera.
  // After assembly: slow idle Y-axis rotation at 0.06 rad/s.
  useFrame((_, rawDelta) => {
    if (!active) return
    const delta = clampFrameDelta(rawDelta)

    if (groupRef.current && assembled) {
      groupRef.current.rotation.y += delta * 0.06 // exactly 0.06 rad/s idle rotation
    }

    nodeRefs.current.forEach((node, index) => {
      if (node) node.rotateOnAxis(NODE_AXES[index], delta * NODE_SPEEDS[index])
    })
  })

  return (
    <>
      <ambientLight intensity={0.45} />
      <group ref={groupRef} frustumCulled>
        {SCATTERED.map((position, index) => (
          <mesh
            key={index}
            ref={(node) => { nodeRefs.current[index] = node }}
            position={reducedMotion ? ASSEMBLED[index] : position}
            geometry={geometry}
            material={nodeMaterial}
            frustumCulled
          />
        ))}
        {edgeLines.map((lineObj, index) => (
          <primitive key={index} object={lineObj} />
        ))}
      </group>
    </>
  )
}

// Mobile (<768px): render simplified static scene (6 nodes instead of 10)
function StaticHeroFallback() {
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label="Schematic system topology (6-node simplified)" className="h-full w-full">
      <g fill="none" stroke="rgba(166,124,61,0.72)" strokeWidth="1.5">
        <path d="M48 90H100L140 60H180L220 90H272" />
        <path d="M100 90L140 120H180L220 90" />
      </g>
      {[48, 100, 140, 180, 220, 272].map((x, index) => (
        <circle
          key={x}
          cx={x}
          cy={index === 2 ? 60 : index === 3 ? 60 : 90}
          r="6"
          fill="#060e18"
          stroke={index % 2 === 0 ? '#a67c3d' : '#4cb8c4'}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  )
}

export default function HeroCanvas({ assembled = false, reducedMotion: reducedMotionProp }: HeroCanvasProps) {
  const userPrefersReducedMotion = useReducedMotion()
  const reducedMotion = Boolean(reducedMotionProp || userPrefersReducedMotion)
  const narrowScreen = useNarrowScreen()
  const containerRef = useRef<HTMLDivElement>(null)
  const active = useViewportActivity(containerRef, reducedMotion || narrowScreen)

  // On the FIRST scroll event with scrollY > 10 (one-time; remove the listener after firing)
  const [hasScrolled, setHasScrolled] = useState(assembled)

  useEffect(() => {
    if (hasScrolled || reducedMotion) return
    const onScroll = () => {
      if (window.scrollY > 10) {
        setHasScrolled(true)
        window.removeEventListener('scroll', onScroll)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [hasScrolled, reducedMotion])

  const isAssembled = Boolean(assembled || hasScrolled)

  if (reducedMotion || narrowScreen) {
    return (
      <div ref={containerRef} className="h-full w-full" aria-hidden="true">
        <StaticHeroFallback />
      </div>
    )
  }

  return (
    <div ref={containerRef} className="h-full w-full" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 60 }}
        dpr={[1, 1.5]}
        frameloop={active ? 'always' : 'demand'}
        resize={{ scroll: false, debounce: { resize: 150, scroll: 50 } }}
        gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <HeroScene assembled={isAssembled} active={active} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  )
}
