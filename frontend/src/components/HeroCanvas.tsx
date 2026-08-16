import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta, getPreferredDevicePixelRatio } from '../lib/motion'

type VectorTuple = [number, number, number]

interface HeroCanvasProps {
  assembled: boolean
  reducedMotion: boolean
}

const SCATTERED: readonly VectorTuple[] = [
  [-5.5, 2.8, -3], [-3.2, -2.4, -1.5], [-6, -0.5, 1], [0, 3.2, -2], [2.5, 1, 1.5],
  [5.8, 2.2, -1], [4, -2.8, 0.5], [0.5, -3, 2], [-1.5, 0, 2.5], [6.5, -0.5, -2],
]

const ASSEMBLED: readonly VectorTuple[] = [
  [-6, 0, 0], [-4, 1.2, 0.5], [-2, 0, 0], [0, 1.2, -0.5], [0, -1.2, 0.5],
  [2, 0, 0], [4, 1.2, -0.5], [4, -1.2, 0.5], [6, 0, 0], [3, 0, 0],
]

const EDGES: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5], [5, 6], [5, 7], [6, 8], [7, 8], [9, 5], [9, 6],
]

const NODE_AXES = [
  new THREE.Vector3(1, 0.4, 0.2).normalize(), new THREE.Vector3(0.2, 1, 0.5).normalize(),
  new THREE.Vector3(0.6, 0.3, 1).normalize(), new THREE.Vector3(1, 0.2, 0.6).normalize(),
  new THREE.Vector3(0.3, 1, 0.7).normalize(), new THREE.Vector3(0.8, 0.5, 0.1).normalize(),
  new THREE.Vector3(0.1, 0.7, 1).normalize(), new THREE.Vector3(0.7, 0.1, 0.9).normalize(),
  new THREE.Vector3(0.5, 1, 0.3).normalize(), new THREE.Vector3(1, 0.6, 0.3).normalize(),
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

function AdaptiveQuality({ active }: { active: boolean }) {
  const { gl } = useThree()
  const slowFrameCount = useRef(0)
  const stableFrameCount = useRef(0)
  const reducedQuality = useRef(false)

  useFrame((_, delta) => {
    if (!active) return
    const frameTime = clampFrameDelta(delta)
    slowFrameCount.current = frameTime > 0.02 ? slowFrameCount.current + 1 : 0
    stableFrameCount.current = frameTime < 0.016 ? stableFrameCount.current + 1 : 0

    if (!reducedQuality.current && slowFrameCount.current >= 90) {
      reducedQuality.current = true
      gl.setPixelRatio(1)
      slowFrameCount.current = 0
      stableFrameCount.current = 0
    } else if (reducedQuality.current && stableFrameCount.current >= 240) {
      reducedQuality.current = false
      gl.setPixelRatio(getPreferredDevicePixelRatio())
      stableFrameCount.current = 0
    }
  })

  return null
}

function HeroScene({ assembled, active, reducedMotion }: { assembled: boolean; active: boolean; reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const nodeRefs = useRef<(THREE.Mesh | null)[]>([])
  const pointerRef = useRef({ x: 0, y: 0 })
  const currentPointer = useRef({ x: 0, y: 0 })
  const { camera } = useThree()

  const geometry = useMemo(() => new THREE.IcosahedronGeometry(0.18, 0), [])
  const nodeMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#c9d6e3', wireframe: true }), [])
  const edgeGeometry = useMemo(() => {
    const coordinates = new Float32Array(EDGES.length * 6)
    EDGES.forEach(([from, to], index) => {
      coordinates.set(SCATTERED[from], index * 6)
      coordinates.set(SCATTERED[to], index * 6 + 3)
    })
    const nextGeometry = new THREE.BufferGeometry()
    nextGeometry.setAttribute('position', new THREE.BufferAttribute(coordinates, 3))
    return nextGeometry
  }, [])
  const edgeMaterial = useMemo(() => new THREE.LineBasicMaterial({ color: '#a67c3d', transparent: true, opacity: reducedMotion ? 0.85 : 0 }), [reducedMotion])

  useEffect(() => () => {
    geometry.dispose()
    nodeMaterial.dispose()
    edgeGeometry.dispose()
    edgeMaterial.dispose()
  }, [edgeGeometry, edgeMaterial, geometry, nodeMaterial])

  useEffect(() => {
    if (reducedMotion) return
    const onPointerMove = (event: PointerEvent) => {
      pointerRef.current.x = (event.clientX / window.innerWidth - 0.5) * 2
      pointerRef.current.y = -(event.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [reducedMotion])

  useEffect(() => {
    const nodes = nodeRefs.current.filter((node): node is THREE.Mesh => node !== null)
    const edgePositions = edgeGeometry.getAttribute('position') as THREE.BufferAttribute
    const updateEdges = (positions: readonly VectorTuple[]) => {
      EDGES.forEach(([from, to], index) => {
        edgePositions.setXYZ(index * 2, ...positions[from])
        edgePositions.setXYZ(index * 2 + 1, ...positions[to])
      })
      edgePositions.needsUpdate = true
    }

    if (reducedMotion) {
      nodes.forEach((node, index) => node.position.fromArray(ASSEMBLED[index]))
      updateEdges(ASSEMBLED)
      edgeMaterial.opacity = 0.85
      return
    }

    nodes.forEach((node, index) => node.position.fromArray(SCATTERED[index]))
    updateEdges(SCATTERED)
    edgeMaterial.opacity = 0
    if (!assembled || nodes.length !== ASSEMBLED.length) return

    const context = gsap.context(() => {
      const timeline = gsap.timeline()
      nodes.forEach((node, index) => {
        const [x, y, z] = ASSEMBLED[index]
        timeline.to(node.position, { x, y, z, duration: 0.48, ease: 'power2.out' }, index * 0.045)
      })
      timeline.call(() => updateEdges(ASSEMBLED), [], 0.9).to(edgeMaterial, { opacity: 0.85, duration: 0.32, ease: 'power1.out' }, 0.9)
    })
    return () => context.revert()
  }, [assembled, edgeGeometry, edgeMaterial, reducedMotion])

  useFrame((_, rawDelta) => {
    if (!active) return
    const delta = clampFrameDelta(rawDelta)
    currentPointer.current.x += (pointerRef.current.x - currentPointer.current.x) * Math.min(1, delta * 5)
    currentPointer.current.y += (pointerRef.current.y - currentPointer.current.y) * Math.min(1, delta * 5)
    camera.rotation.y = currentPointer.current.x * THREE.MathUtils.degToRad(7)
    camera.rotation.x = currentPointer.current.y * THREE.MathUtils.degToRad(5)

    if (groupRef.current && assembled) groupRef.current.rotation.y += delta * 0.035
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
        <lineSegments geometry={edgeGeometry} material={edgeMaterial} frustumCulled />
      </group>
      <AdaptiveQuality active={active} />
    </>
  )
}

function StaticHeroFallback() {
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label="Schematic system topology" className="h-full w-full">
      <g fill="none" stroke="rgba(166,124,61,0.72)" strokeWidth="1.5">
        <path d="M48 90H104L144 54H200L240 90H288" />
        <path d="M104 90L144 126H200" />
      </g>
      {[48, 104, 144, 200, 240, 288].map((x, index) => <circle key={x} cx={x} cy={index === 2 ? 54 : 90} r="7" fill="#060e18" stroke={index === 2 ? '#a67c3d' : '#c9d6e3'} />)}
      <circle cx="144" cy="126" r="7" fill="#060e18" stroke="#c9d6e3" />
    </svg>
  )
}

export default function HeroCanvas({ assembled, reducedMotion: reducedMotionProp }: HeroCanvasProps) {
  const userPrefersReducedMotion = useReducedMotion()
  const reducedMotion = reducedMotionProp || userPrefersReducedMotion
  const narrowScreen = useNarrowScreen()
  const containerRef = useRef<HTMLDivElement>(null)
  const active = useViewportActivity(containerRef, reducedMotion || narrowScreen)

  if (reducedMotion || narrowScreen) {
    return <div ref={containerRef} className="h-full w-full" aria-hidden="true"><StaticHeroFallback /></div>
  }

  return (
    <div ref={containerRef} className="h-full w-full" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 60 }}
        dpr={[1, getPreferredDevicePixelRatio()]}
        frameloop={active ? 'always' : 'demand'}
        resize={{ scroll: false, debounce: { resize: 150, scroll: 50 } }}
        gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <HeroScene assembled={assembled} active={active} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  )
}
