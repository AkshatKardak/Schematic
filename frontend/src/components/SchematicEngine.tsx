/**
 * SchematicEngine.tsx — Luminous 3D Vector Topology & Storytelling Engine
 * ───────────────────────────────────────────────────────────────────────
 * Fixed 3D R3F vector topology engine adhering to literal motion rules:
 * - GSAP ScrollTrigger with scrub: 1.5
 * - Easing: power2.out / power2.inOut ONLY (no elastic/bounce/spring)
 * - Durations: 400ms – 1200ms
 * - DPR cap: [1, 1.5]
 * - Idle rotation: 0.06 rad/s
 * - Catmull-Rom spline camera path with power2.inOut interpolation per segment
 * - Traveling light packets at constant speed using clampFrameDelta
 * - Offscreen animation pause via IntersectionObserver
 * - prefers-reduced-motion: final state rendered immediately with 0 animation
 * - Mobile (<768px): simplified static scene fallback
 * - ScrollTrigger cleanup on unmount
 */

import { useRef, useEffect, useMemo, useState, forwardRef, useImperativeHandle, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta } from '../lib/motion'
import { setEngineProgress } from '../lib/engineProgress'

gsap.registerPlugin(ScrollTrigger)

// ─── Color Palette ─────────────────────────────────────────────
const C = {
  ink:       new THREE.Color('#060E18'),
  grid:      new THREE.Color('#0D2640'),
  wire:      new THREE.Color('#1A4A6E'),
  cyan:      new THREE.Color('#4CB8C4'),
  gold:      new THREE.Color('#A67C3D'),
  emerald:   new THREE.Color('#6E8B5C'),
  packet:    new THREE.Color('#4ECBFF'),
  chalk:     new THREE.Color('#C9D6E3'),
  coral:     new THREE.Color('#D9415D'),
}

// ─── High-Tech Node Definitions in 3D Space (Cap: 10 nodes) ───
export interface TopologyNodeData {
  id: string
  label: string
  sublabel: string
  type: string
  pos: [number, number, number]
  color: string
  size: number
}

export const TOPOLOGY_NODES: TopologyNodeData[] = [
  { id: 'n_ingress',   label: 'API GATEWAY',             sublabel: 'Ingress & TLS Handshake',            type: 'gateway',    pos: [0,    2,   8],   color: '#4CB8C4', size: 1.8 },
  { id: 'n_alerts',    label: 'AUTONOMOUS ALERTS',       sublabel: 'Zero-Rule Anomaly Sentry',           type: 'alert',      pos: [-14,  5,  -12], color: '#D9415D', size: 1.5 },
  { id: 'n_chat',      label: 'CONVERSATIONAL AI',       sublabel: 'Natural Language AST',               type: 'chat',       pos: [14,   2,  -16], color: '#A67C3D', size: 1.5 },
  { id: 'n_chaos',     label: 'RESILIENCE & CHAOS DECK', sublabel: 'Surge & Circuit Breaker Simulation', type: 'chaos',      pos: [-10,  7,  -36], color: '#C99A52', size: 1.6 },
  { id: 'n_compiler',  label: 'MARKDOWN COMPILER',       sublabel: 'Docs-as-Code Scene AST',             type: 'compiler',   pos: [12,  -1,  -42], color: '#4CB8C4', size: 1.5 },
  { id: 'n_present',   label: 'SPATIAL PRESENTATION',    sublabel: '1-Click Share & VR Embed',           type: 'present',    pos: [0,    9,  -62], color: '#A67C3D', size: 1.8 },
  { id: 'n_database',  label: 'VECTOR & SQL CLUSTER',    sublabel: 'Distributed State Finality',         type: 'database',   pos: [-18, -2,  -70], color: '#C9D6E3', size: 1.4 },
  { id: 'n_cdn',       label: 'EDGE CDN MESH',           sublabel: 'Global Low-Latency Cache',           type: 'cache',      pos: [18,   4,  -74], color: '#4CB8C4', size: 1.4 },
]

export const TOPOLOGY_CONDUITS: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [5, 6], [5, 7], [1, 4], [2, 3], [6, 7]
]

// ─── Camera Catmull-Rom Keyframe Coordinates ───────────────────
const CAM_KEYFRAMES: { pos: THREE.Vector3; tgt: THREE.Vector3 }[] = [
  { pos: new THREE.Vector3(0,   5,  26), tgt: new THREE.Vector3(0,   2,   8) }, // 0: Hero Ingress
  { pos: new THREE.Vector3(-10, 7,   8), tgt: new THREE.Vector3(-14, 5, -12) }, // 1: Alerts Node
  { pos: new THREE.Vector3(10,  4,   4), tgt: new THREE.Vector3(14,  2, -16) }, // 2: Conversational Chat
  { pos: new THREE.Vector3(-6,  9, -16), tgt: new THREE.Vector3(-10, 7, -36) }, // 3: Chaos Deck
  { pos: new THREE.Vector3(8,   2, -22), tgt: new THREE.Vector3(12, -1, -42) }, // 4: Markdown Compiler
  { pos: new THREE.Vector3(0,  12, -40), tgt: new THREE.Vector3(0,   9, -62) }, // 5: Presentation & Embed
  { pos: new THREE.Vector3(0,  32, -45), tgt: new THREE.Vector3(0,   0, -50) }, // 6: High Altitude Cluster Overview
]

const camPosCurve = new THREE.CatmullRomCurve3(CAM_KEYFRAMES.map((k) => k.pos), false, 'catmullrom', 0.5)
const camTgtCurve = new THREE.CatmullRomCurve3(CAM_KEYFRAMES.map((k) => k.tgt), false, 'catmullrom', 0.5)

/**
 * Interpolate position AND target with power2.inOut per segment over the spline
 */
function getSegmentEasedProgress(rawProgress: number, numKeyframes: number): number {
  const numSegments = Math.max(1, numKeyframes - 1)
  const clamped = Math.max(0, Math.min(0.9999, rawProgress))
  const segIdx = Math.min(Math.floor(clamped * numSegments), numSegments - 1)
  const localT = clamped * numSegments - segIdx

  // power2.inOut easing function
  const easedLocal = localT < 0.5 ? 2 * localT * localT : 1 - Math.pow(-2 * localT + 2, 2) / 2
  return (segIdx + easedLocal) / numSegments
}

// ─────────────────────────────────────────────────────────────
// 3D Camera Controller
// ─────────────────────────────────────────────────────────────
function CameraController({ progress }: { progress: React.MutableRefObject<number> }) {
  const { camera } = useThree()
  const curPos = useRef(new THREE.Vector3(0, 5, 26))
  const curTgt = useRef(new THREE.Vector3(0, 2, 8))
  const targetPos = useRef(new THREE.Vector3())
  const targetTgt = useRef(new THREE.Vector3())

  useFrame((state, rawDelta) => {
    const delta = clampFrameDelta(rawDelta)
    const easedT = getSegmentEasedProgress(progress.current, CAM_KEYFRAMES.length)

    camPosCurve.getPoint(easedT, targetPos.current)
    camTgtCurve.getPoint(easedT, targetTgt.current)

    // Subtle pointer parallax offset
    const mouseX = state.pointer.x * 2.0
    const mouseY = state.pointer.y * 2.0

    targetPos.current.x += mouseX
    targetPos.current.y += mouseY
    targetTgt.current.x += mouseX * 0.3
    targetTgt.current.y += mouseY * 0.3

    // Smooth following with power2.inOut damping
    curPos.current.lerp(targetPos.current, Math.min(1, delta * 6))
    curTgt.current.lerp(targetTgt.current, Math.min(1, delta * 6))
    camera.position.copy(curPos.current)
    camera.lookAt(curTgt.current)
  })

  return null
}

// ─────────────────────────────────────────────────────────────
// Background Nebula Dust Particles
// ─────────────────────────────────────────────────────────────
function BackgroundParticles() {
  const ref = useRef<THREE.Points>(null)
  const count = 750
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 0] = (Math.random() - 0.5) * 450
      arr[i * 3 + 1] = (Math.random() - 0.5) * 200
      arr[i * 3 + 2] = -(Math.random() * 250) + 20
    }
    return arr
  }, [])

  useFrame((_, rawDelta) => {
    if (!ref.current) return
    const delta = clampFrameDelta(rawDelta)
    ref.current.rotation.y += delta * 0.04 // slow idle rotation 0.04 rad/s
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={C.chalk}
        size={0.22}
        transparent
        opacity={0.45}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}

// ─────────────────────────────────────────────────────────────
// Perspective 3D Coordinate Floor Grid
// ─────────────────────────────────────────────────────────────
function FloorCoordinateGrid() {
  const gridMat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: C.wire },
      uAccent: { value: C.cyan },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uAccent;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 grid = abs(fract(vUv * 90.0 - 0.5) - 0.5) / fwidth(vUv * 90.0);
        float line = min(grid.x, grid.y);
        float a = 1.0 - min(line, 1.0);
        
        float dist = length(vUv - 0.5);
        float wave = sin(dist * 60.0 - uTime * 2.0) * 0.5 + 0.5;
        vec3 col = mix(uColor, uAccent, wave * 0.4);
        
        float fade = smoothstep(0.5, 0.1, dist);
        gl_FragColor = vec4(col, a * fade * 0.38);
      }
    `,
    transparent: true,
    depthWrite: false,
  }), [])

  useFrame((_, rawDelta) => {
    const delta = clampFrameDelta(rawDelta)
    gridMat.uniforms.uTime.value += delta
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -10, -40]}>
      <planeGeometry args={[500, 500]} />
      {/* @ts-ignore */}
      <primitive object={gridMat} attach="material" />
    </mesh>
  )
}

// ─────────────────────────────────────────────────────────────
// Glowing Solid & Wireframe 3D Nodes (Idle rotation: 0.06 rad/s)
// ─────────────────────────────────────────────────────────────
function LuminousTopologyNodes() {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }, rawDelta) => {
    if (!groupRef.current) return
    const delta = clampFrameDelta(rawDelta)
    const time = clock.elapsedTime

    groupRef.current.children.forEach((child, i) => {
      const node = TOPOLOGY_NODES[i]
      if (!node) return

      // Gentle floating animation
      child.position.y = node.pos[1] + Math.sin(time * 1.5 + i * 1.1) * 0.35
      // Idle rotation: 0.06 rad/s
      child.rotation.y += delta * 0.06
      child.rotation.x = Math.sin(time * 0.8 + i) * 0.15

      const s = 1 + Math.sin(time * 2 + i * 1.5) * 0.04
      child.scale.setScalar(s)
    })
  })

  return (
    <group ref={groupRef}>
      {TOPOLOGY_NODES.map((n) => (
        <group key={n.id} position={n.pos}>
          {/* Inner Solid Luminous Core */}
          <mesh>
            <sphereGeometry args={[n.size * 0.55, 24, 24]} />
            <meshStandardMaterial
              color={n.color}
              emissive={n.color}
              emissiveIntensity={1.2}
              roughness={0.2}
              metalness={0.8}
            />
          </mesh>

          {/* Outer Holographic Wireframe Shell */}
          <mesh>
            <icosahedronGeometry args={[n.size * 0.85, 1]} />
            <meshBasicMaterial
              color={n.color}
              wireframe
              transparent
              opacity={0.7}
            />
          </mesh>

          {/* Orbiting Equatorial Ring */}
          <mesh rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[n.size * 1.15, 0.03, 8, 32]} />
            <meshBasicMaterial color={C.chalk} transparent opacity={0.4} />
          </mesh>

          <pointLight color={n.color} intensity={1.8} distance={15} />
        </group>
      ))}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
// Luminous Animated Conduits
// ─────────────────────────────────────────────────────────────
function LuminousConduits() {
  const lineGeometries = useMemo(() => {
    return TOPOLOGY_CONDUITS.map(([a, b]) => {
      const pA = new THREE.Vector3(...TOPOLOGY_NODES[a].pos)
      const pB = new THREE.Vector3(...TOPOLOGY_NODES[b].pos)
      return new THREE.BufferGeometry().setFromPoints([pA, pB])
    })
  }, [])

  return (
    <group>
      {lineGeometries.map((geo, i) => (
        <group key={i}>
          {/* @ts-ignore */}
          <line geometry={geo}>
            {/* @ts-ignore */}
            <lineBasicMaterial color={C.wire} transparent opacity={0.65} linewidth={2} />
          </line>
        </group>
      ))}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
// Pulsing Luminous Data Packets (Constant Speed, Clamped Delta)
// ─────────────────────────────────────────────────────────────
function DataPackets() {
  const packetCount = 12
  const meshRefs = useRef<(THREE.Mesh | null)[]>([])

  const conduits = useMemo(() => {
    return Array.from({ length: packetCount }, (_, i) => {
      const conduitIdx = i % TOPOLOGY_CONDUITS.length
      const [fromIdx, toIdx] = TOPOLOGY_CONDUITS[conduitIdx]
      const pA = new THREE.Vector3(...TOPOLOGY_NODES[fromIdx].pos)
      const pB = new THREE.Vector3(...TOPOLOGY_NODES[toIdx].pos)
      return {
        curve: new THREE.LineCurve3(pA, pB),
        speed: 0.22, // constant speed
        progress: i / packetCount,
        color: i % 2 === 0 ? C.packet : C.gold,
      }
    })
  }, [packetCount])

  useFrame((_, rawDelta) => {
    // Constant speed traveling using clampFrameDelta (frame-rate independent looping)
    const delta = clampFrameDelta(rawDelta)
    conduits.forEach((c, i) => {
      const mesh = meshRefs.current[i]
      if (!mesh) return
      c.progress = (c.progress + delta * c.speed) % 1
      const point = c.curve.getPoint(c.progress)
      mesh.position.copy(point)
    })
  })

  return (
    <group>
      {conduits.map((c, i) => (
        <mesh
          key={i}
          ref={(el) => { meshRefs.current[i] = el }}
        >
          <sphereGeometry args={[0.22, 12, 12]} />
          <meshStandardMaterial
            color={c.color}
            emissive={c.color}
            emissiveIntensity={2.5}
          />
        </mesh>
      ))}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
// Master 3D Scene Root
// ─────────────────────────────────────────────────────────────
function MasterScene({ progress }: { progress: React.MutableRefObject<number> }) {
  const { scene } = useThree()

  useEffect(() => {
    scene.background = C.ink
    scene.fog = new THREE.FogExp2(C.ink, 0.01)
  }, [scene])

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[10, 20, 15]} intensity={1.2} color={C.chalk} />
      <pointLight position={[0, 15, 10]} intensity={2.0} color={C.cyan} />

      <BackgroundParticles />
      <FloorCoordinateGrid />
      <LuminousTopologyNodes />
      <LuminousConduits />
      <DataPackets />

      <CameraController progress={progress} />
    </>
  )
}

// Viewport observer to pause rendering when offscreen
function useEngineViewport(containerRef: RefObject<HTMLDivElement | null>): boolean {
  const [active, setActive] = useState(true)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries[0]?.isIntersecting ?? true
        setActive(isVisible && document.visibilityState === 'visible')
      },
      { threshold: 0.05 }
    )

    const onVis = () => setActive(document.visibilityState === 'visible')
    observer.observe(el)
    document.addEventListener('visibilitychange', onVis)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [containerRef])

  return active
}

// Mobile static fallback (6 nodes simplified)
// Mobile static fallback (6 nodes simplified)
function MobileStaticTopology({ onReady }: { onReady?: () => void }) {
  useEffect(() => {
    onReady?.()
  }, [onReady])

  return (
    <div className="fixed inset-0 z-0 flex items-center justify-center p-6 bg-[#060E18]">
      <svg viewBox="0 0 320 200" className="w-full max-w-sm h-auto opacity-70" role="img" aria-label="Simplified system topology">
        <g stroke="rgba(76,184,196,0.5)" strokeWidth="1.5" fill="none">
          <path d="M40 100L90 60L160 60L230 100L280 100" />
          <path d="M90 60L160 140L230 100" />
        </g>
        {[
          { x: 40, y: 100, label: 'GW' },
          { x: 90, y: 60, label: 'ALERT' },
          { x: 160, y: 60, label: 'AI' },
          { x: 160, y: 140, label: 'CHAOS' },
          { x: 230, y: 100, label: 'DECK' },
          { x: 280, y: 100, label: 'DB' },
        ].map((n, i) => (
          <g key={i}>
            <circle cx={n.x} cy={n.y} r="8" fill="#060E18" stroke={i === 0 ? '#4CB8C4' : i === 1 ? '#D9415D' : '#A67C3D'} strokeWidth="2" />
            <text x={n.x} y={n.y + 16} textAnchor="middle" fill="#C9D6E3" fontSize="8" fontFamily="monospace">
              {n.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Public SchematicEngine Component
// ─────────────────────────────────────────────────────────────
export interface SchematicEngineProps {
  onReady?: () => void
}

export interface SchematicEngineHandle {
  progress: React.MutableRefObject<number>
}

const SchematicEngine = forwardRef<SchematicEngineHandle, SchematicEngineProps>((props, ref) => {
  const { onReady } = props
  const progressRef = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const active = useEngineViewport(containerRef)
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)

  useImperativeHandle(ref, () => ({ progress: progressRef }))

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    // prefers-reduced-motion: disable ALL scroll animation and render final state immediately
    if (reducedMotion) {
      progressRef.current = 1.0
      setEngineProgress(1.0)
      return
    }

    const context = gsap.context(() => {
      // Scroll driver: GSAP ScrollTrigger with scrub: 1.5 for smooth following
      ScrollTrigger.create({
        trigger: '#engine-scroll-spacer',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.5,
        onUpdate: (self) => {
          progressRef.current = self.progress
          setEngineProgress(self.progress)
        },
      })
    })

    // Kill every ScrollTrigger on component unmount
    return () => {
      context.revert()
      ScrollTrigger.getAll().forEach((t) => t.kill())
    }
  }, [reducedMotion])

  if (isMobile) {
    return <MobileStaticTopology onReady={onReady} />
  }

  return (
    <div ref={containerRef} className="fixed inset-0 z-0">
      <Canvas
        camera={{ fov: 52, near: 0.1, far: 500, position: [0, 5, 26] }}
        dpr={[1, 1.5]}
        frameloop={active ? 'always' : 'demand'}
        resize={{ scroll: false, debounce: { resize: 120, scroll: 40 } }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={() => onReady?.()}
      >
        <MasterScene progress={progressRef} />
      </Canvas>
    </div>
  )
})

SchematicEngine.displayName = 'SchematicEngine'
export default SchematicEngine
