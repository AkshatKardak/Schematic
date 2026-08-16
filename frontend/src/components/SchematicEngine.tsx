/**
 * SchematicEngine.tsx
 * ─────────────────────────────────────────────────────────────
 * ONE persistent React Three Fiber canvas that drives the entire
 * landing experience. A master GSAP ScrollTrigger timeline maps
 * scroll progress → camera position/target → world state.
 *
 * Chapters (matched to Landing story):
 *   0  ENTER THE ENGINE      – dark, blueprint grid, wireframe emerge
 *   1  ATMOSPHERE            – slow forward push, coordinate HUD fades in
 *   2  SYSTEM ASSEMBLES      – nodes scatter then connect
 *   3  ENTER THE NODE        – camera flies into the central node
 *   4  API PIPELINE          – packets travel the pipeline
 *   5  PRODUCT DEMO          – editor workstation assembles
 *   6  THE WORLDS            – camera sweeps across domain environments
 *   7  PRESENTATION          – fullscreen reveal of output
 *   8  ANALYTICS             – camera rises, heatmap paths appear
 *   9  PRICING / EXIT        – environment dissolves to blueprint paper
 */

import { useRef, useEffect, useMemo, useState, forwardRef, useImperativeHandle } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta, getPreferredDevicePixelRatio } from '../lib/motion'
import { setEngineProgress } from '../lib/engineProgress'

gsap.registerPlugin(ScrollTrigger)

// ─── palette (preserved from existing brand) ──────────────────
const C = {
  ink:    new THREE.Color('#060E18'),
  grid:   new THREE.Color('#0D2640'),
  wire:   new THREE.Color('#1A4A6E'),
  node:   new THREE.Color('#1E6B8C'),
  accent: new THREE.Color('#A67C3D'),
  packet: new THREE.Color('#4ECBFF'),
  paper:  new THREE.Color('#C9D6E3'),
  dim:    new THREE.Color('#091525'),
}

// ─────────────────────────────────────────────────────────────
// Wireframe topology nodes positions & edges
// ─────────────────────────────────────────────────────────────
const NODE_POSITIONS: [number, number, number][] = [
  [0,   0,   0],
  [-18, 4, -22],
  [20,  2, -18],
  [-10, 8, -40],
  [14, -2, -44],
  [0,  12, -60],
  [-24, 0, -60],
  [26,  6, -60],
  [-6,  4, -82],
  [8,  -4, -90],
]

const EDGES: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [5, 6], [5, 7], [6, 8], [7, 8], [8, 9]
]

const WORLD_RINGS = [
  { color: '#1E6B8C', axis: [1, 0, 0] as [number, number, number], speed: 0.003, offset: [0, 0, -110] as [number, number, number] },
  { color: '#A67C3D', axis: [0, 1, 0] as [number, number, number], speed: 0.004, offset: [40, 0, -130] as [number, number, number] },
  { color: '#4ECBFF', axis: [0, 0, 1] as [number, number, number], speed: 0.002, offset: [-40, 0, -130] as [number, number, number] },
  { color: '#2BCB9B', axis: [1, 1, 0] as [number, number, number], speed: 0.005, offset: [0, 20, -150] as [number, number, number] },
  { color: '#D9415D', axis: [0, 1, 1] as [number, number, number], speed: 0.003, offset: [0, -20, -150] as [number, number, number] },
]
const WORLD_RING_AXES = WORLD_RINGS.map((ring) => new THREE.Vector3(...ring.axis).normalize())

// ─────────────────────────────────────────────────────────────
// Particle field (background depth)
// ─────────────────────────────────────────────────────────────
function ParticleField() {
  const ref = useRef<THREE.Points>(null)
  const count = 700
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 0] = (Math.random() - 0.5) * 400
      arr[i * 3 + 1] = (Math.random() - 0.5) * 160
      arr[i * 3 + 2] = -(Math.random() * 300)
    }
    return arr
  }, [])

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.elapsedTime * 0.005
    }
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={C.wire}
        size={0.14}
        transparent
        opacity={0.35}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}

// ─────────────────────────────────────────────────────────────
// Camera Controller — driven by scroll progress
// ─────────────────────────────────────────────────────────────
const CAM_KEYFRAMES: { pos: THREE.Vector3; tgt: THREE.Vector3 }[] = [
  { pos: new THREE.Vector3(0,  4,  30), tgt: new THREE.Vector3(0,  0,   0) }, // ch0
  { pos: new THREE.Vector3(0,  3,  18), tgt: new THREE.Vector3(0,  1,  -10) }, // ch1
  { pos: new THREE.Vector3(0,  6,   0), tgt: new THREE.Vector3(0,  2,  -20) }, // ch2
  { pos: new THREE.Vector3(0,  0,  -8), tgt: new THREE.Vector3(0,  0,  -30) }, // ch3 enter node
  { pos: new THREE.Vector3(0, -1, -28), tgt: new THREE.Vector3(0,  0,  -50) }, // ch4 pipeline
  { pos: new THREE.Vector3(8,  4, -50), tgt: new THREE.Vector3(0,  2,  -65) }, // ch5 editor
  { pos: new THREE.Vector3(0,  8, -80), tgt: new THREE.Vector3(0,  0, -120) }, // ch6 worlds
  { pos: new THREE.Vector3(0, 14, -100),tgt: new THREE.Vector3(0,  4, -110) }, // ch7 presentation
  { pos: new THREE.Vector3(0, 30, -80), tgt: new THREE.Vector3(0,  0,  -80) }, // ch8 analytics
  { pos: new THREE.Vector3(0, 60, -60), tgt: new THREE.Vector3(0, -4,  -60) }, // ch9 exit
]

const camPosCurve = new THREE.CatmullRomCurve3(CAM_KEYFRAMES.map((k) => k.pos), false, 'catmullrom', 0.5)
const camTgtCurve = new THREE.CatmullRomCurve3(CAM_KEYFRAMES.map((k) => k.tgt), false, 'catmullrom', 0.5)

function CameraController({ progress }: { progress: React.MutableRefObject<number> }) {
  const { camera } = useThree()
  const curPos = useRef(new THREE.Vector3())
  const curTgt = useRef(new THREE.Vector3())
  const targetPos = useRef(new THREE.Vector3())
  const targetTgt = useRef(new THREE.Vector3())

  useFrame((state) => {
    const t = Math.max(0, Math.min(0.9999, progress.current))
    camPosCurve.getPoint(t, targetPos.current)
    camTgtCurve.getPoint(t, targetTgt.current)

    // AR/VR Spatial Pointer Parallax
    const mouseX = state.pointer.x * 3.5
    const mouseY = state.pointer.y * 3.5

    targetPos.current.x += mouseX
    targetPos.current.y += mouseY
    targetTgt.current.x += mouseX * 0.6
    targetTgt.current.y += mouseY * 0.6

    curPos.current.lerp(targetPos.current, 0.05)
    curTgt.current.lerp(targetTgt.current, 0.05)
    camera.position.copy(curPos.current)
    camera.lookAt(curTgt.current)
  })

  return null
}

// ─────────────────────────────────────────────────────────────
// Fog controller
// ─────────────────────────────────────────────────────────────
function FogController({ progress }: { progress: React.MutableRefObject<number> }) {
  const { scene } = useThree()

  useEffect(() => {
    if (!scene.fog) {
      scene.fog = new THREE.FogExp2(C.ink, 0.012)
    }
  }, [scene])

  useFrame(() => {
    if (!scene.fog) return
    const t = progress.current
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = Math.max(0.002, 0.012 - t * 0.007)
    }
  })

  return null
}

// ─────────────────────────────────────────────────────────────
// Live Animated Components inside Scene
// ─────────────────────────────────────────────────────────────
function BlueprintGridLive({ progress }: { progress: React.MutableRefObject<number> }) {
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const opRef = useRef(0)

  const shader = useMemo(() => ({
    uniforms: { uColor: { value: C.grid }, uOpacity: { value: 0.0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity; uniform float uTime; varying vec2 vUv;
      void main() {
        vec2 g = abs(fract(vUv * 80.0 - 0.5) - 0.5) / fwidth(vUv * 80.0);
        float line = min(g.x, g.y);
        float a = 1.0 - min(line, 1.0);
        a *= 0.3 + 0.05 * sin(uTime * 0.4 + vUv.x * 10.0);
        float edge = smoothstep(0.5, 0.3, length(vUv - 0.5));
        gl_FragColor = vec4(uColor, a * edge * uOpacity);
      }
    `,
    transparent: true, depthWrite: false,
  }), [])

  useFrame(({ clock }) => {
    if (!matRef.current) return
    const v = progress.current
    opRef.current = v < 0.05 ? v / 0.05 : v > 0.88 ? (1 - v) / 0.12 : 1
    matRef.current.uniforms.uOpacity.value += (opRef.current - matRef.current.uniforms.uOpacity.value) * 0.04
    matRef.current.uniforms.uTime.value = clock.elapsedTime
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -8, -40]}>
      <planeGeometry args={[600, 600]} />
      {/* @ts-ignore */}
      <shaderMaterial ref={matRef} {...shader} />
    </mesh>
  )
}

function WireNodesLive({ progress }: { progress: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!groupRef.current) return
    const v = progress.current
    const assembled = Math.max(0, Math.min(1, (v - 0.12) / 0.22))
    const visible = v > 0.08
    groupRef.current.children.forEach((child, i) => {
      const mesh = child as THREE.Mesh
      const mat = mesh.material as THREE.MeshBasicMaterial
      const tgt = visible ? Math.min(1, assembled * 12 - i * 0.9) : 0
      mat.opacity += (Math.max(0, tgt) - mat.opacity) * 0.05
      const s = 1 + 0.04 * Math.sin(Date.now() * 0.001 + i)
      mesh.scale.setScalar(s)
    })
  })

  return (
    <group ref={groupRef}>
      {NODE_POSITIONS.map((pos, i) => (
        <mesh key={i} position={pos}>
          <icosahedronGeometry args={[i === 0 ? 1.6 : 0.9, 1]} />
          <meshBasicMaterial color={i === 0 ? C.accent : C.node} wireframe transparent opacity={0} />
        </mesh>
      ))}
    </group>
  )
}

function ConnectionEdgesLive({ progress }: { progress: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)
  const lines = useMemo(() => EDGES.map(([a, b]) => {
    return new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...NODE_POSITIONS[a]),
      new THREE.Vector3(...NODE_POSITIONS[b]),
    ])
  }), [])

  useFrame(() => {
    if (!groupRef.current) return
    const v = progress.current
    const assembled = Math.max(0, Math.min(1, (v - 0.18) / 0.18))
    groupRef.current.children.forEach((child, i) => {
      const line = child as THREE.Line
      const mat = line.material as THREE.LineBasicMaterial
      const t = Math.max(0, Math.min(1, assembled * EDGES.length - i))
      mat.opacity += (t * 0.55 - mat.opacity) * 0.05
    })
  })

  return (
    <group ref={groupRef}>
      {lines.map((geo, i) => (
        /* @ts-ignore */
        <line key={i} geometry={geo}>
          {/* @ts-ignore */}
          <lineBasicMaterial color={C.wire} transparent opacity={0} />
        </line>
      ))}
    </group>
  )
}

function PacketsLive({ progress }: { progress: React.MutableRefObject<number> }) {
  const refs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)]
  const spline = useMemo(() => {
    const pts = NODE_POSITIONS.map((p) => new THREE.Vector3(...p))
    return new THREE.CatmullRomCurve3(pts)
  }, [])

  useFrame(({ clock }) => {
    const v = progress.current
    const active = v > 0.3
    refs.forEach((ref, i) => {
      if (!ref.current) return
      const p = ((clock.elapsedTime * 0.07 + i * 0.33) % 1)
      const pt = spline.getPoint(p)
      ref.current.position.copy(pt)
      const mat = ref.current.material as THREE.MeshBasicMaterial
      mat.opacity += ((active ? 0.9 : 0) - mat.opacity) * 0.06
    })
  })

  return (
    <>
      {refs.map((ref, i) => (
        <mesh key={i} ref={ref}>
          <sphereGeometry args={[0.18, 6, 6]} />
          <meshBasicMaterial color={C.packet} transparent opacity={0} />
        </mesh>
      ))}
    </>
  )
}

function WorldRingsLive({ progress }: { progress: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!groupRef.current) return
    const v = progress.current
    const visible = v > 0.58 && v < 0.82
    groupRef.current.children.forEach((child, i) => {
      const ring = child as THREE.Mesh
      const mat = ring.material as THREE.MeshBasicMaterial
      const tgt = visible ? 0.45 : 0
      mat.opacity += (tgt - mat.opacity) * 0.04
      const w = WORLD_RINGS[i]
      ring.rotateOnAxis(WORLD_RING_AXES[i], w.speed)
    })
  })

  return (
    <group ref={groupRef}>
      {WORLD_RINGS.map((w, i) => (
        <mesh key={i} position={w.offset}>
          <torusGeometry args={[12, 0.08, 4, 80]} />
          <meshBasicMaterial color={w.color} wireframe transparent opacity={0} />
        </mesh>
      ))}
    </group>
  )
}

function EditorLive({ progress }: { progress: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)
  const panels: { pos: [number, number, number]; size: [number, number]; color: string; t0: number }[] = [
    { pos: [0, 2, -52], size: [16, 9], color: '#0D2640', t0: 0.46 },
    { pos: [-11, 2, -52], size: [4, 9], color: '#091525', t0: 0.48 },
    { pos: [11, 2, -52], size: [4, 9], color: '#091525', t0: 0.50 },
    { pos: [0, -4, -52], size: [16, 1.5], color: '#060E18', t0: 0.52 },
  ]

  useFrame(() => {
    if (!groupRef.current) return
    const v = progress.current
    groupRef.current.children.forEach((child, i) => {
      const mesh = child as THREE.Mesh
      const mat = mesh.material as THREE.MeshBasicMaterial
      const p = panels[i]
      if (!p) return
      const tgt = v > p.t0 && v < 0.72 ? Math.min(1, (v - p.t0) / 0.04) : 0
      mat.opacity += (tgt - mat.opacity) * 0.06
    })
  })

  return (
    <group ref={groupRef}>
      {panels.map((p, i) => (
        <mesh key={i} position={p.pos}>
          <planeGeometry args={p.size} />
          <meshBasicMaterial color={p.color} transparent opacity={0} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

function CanvasPerformanceGovernor({ active }: { active: boolean }) {
  const { gl } = useThree()
  const slowFrames = useRef(0)
  const stableFrames = useRef(0)
  const lowQuality = useRef(false)

  useFrame((_, rawDelta) => {
    if (!active) return
    const delta = clampFrameDelta(rawDelta)
    slowFrames.current = delta > 0.02 ? slowFrames.current + 1 : 0
    stableFrames.current = delta < 0.016 ? stableFrames.current + 1 : 0

    if (!lowQuality.current && slowFrames.current >= 90) {
      lowQuality.current = true
      gl.setPixelRatio(1)
      slowFrames.current = 0
      stableFrames.current = 0
    } else if (lowQuality.current && stableFrames.current >= 240) {
      lowQuality.current = false
      gl.setPixelRatio(getPreferredDevicePixelRatio())
      stableFrames.current = 0
    }
  })

  return null
}

function useEngineCanvasActivity(disabled: boolean): boolean {
  const [active, setActive] = useState(!disabled)

  useEffect(() => {
    if (disabled) {
      setActive(false)
      return
    }

    const spacer = document.getElementById('engine-scroll-spacer')
    if (!spacer) return
    let inViewport = spacer.getBoundingClientRect().bottom > 0 && spacer.getBoundingClientRect().top < window.innerHeight
    const update = () => setActive(inViewport && document.visibilityState === 'visible')
    const observer = new IntersectionObserver((entries) => {
      inViewport = entries[0]?.isIntersecting ?? false
      update()
    }, { threshold: 0, rootMargin: '0px' })
    const onVisibilityChange = () => update()

    observer.observe(spacer)
    document.addEventListener('visibilitychange', onVisibilityChange)
    update()
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [disabled])

  return active
}

// ─────────────────────────────────────────────────────────────
// Master Scene Root
// ─────────────────────────────────────────────────────────────
interface SceneProps {
  progress: React.MutableRefObject<number>
}

function Scene({ progress }: SceneProps) {
  const { scene } = useThree()

  useEffect(() => {
    scene.background = C.ink
    scene.fog = new THREE.FogExp2(C.ink, 0.012)
  }, [scene])

  const p = progress

  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[0, 20, 10]} intensity={1.2} color={C.packet} />
      <pointLight position={[0,  0,  0]} intensity={0.8} color={C.accent} />

      <ParticleField />
      <BlueprintGridLive progress={p} />
      <WireNodesLive progress={p} />
      <ConnectionEdgesLive progress={p} />
      <PacketsLive progress={p} />
      <WorldRingsLive progress={p} />
      <EditorLive progress={p} />

      <CameraController progress={p} />
      <FogController progress={p} />
    </>
  )
}

// ─────────────────────────────────────────────────────────────
// Public SchematicEngine Component
// ─────────────────────────────────────────────────────────────
export interface SchematicEngineHandle {
  progress: React.MutableRefObject<number>
}

const SchematicEngine = forwardRef<SchematicEngineHandle>((_, ref) => {
  const progressRef = useRef(0)
  const reducedMotion = useReducedMotion()
  const active = useEngineCanvasActivity(reducedMotion)

  useImperativeHandle(ref, () => ({ progress: progressRef }))

  useEffect(() => {
    if (reducedMotion) {
      progressRef.current = 0.5
      setEngineProgress(0.5)
      return
    }

    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: '#engine-scroll-spacer',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.2,
          onUpdate: (self) => {
            progressRef.current = self.progress
            setEngineProgress(self.progress)
          },
        },
      })
      timeline.to(progressRef, { current: 1, ease: 'none', duration: 1 })
    })

    return () => context.revert()
  }, [reducedMotion])

  return (
    <Canvas
      style={{ position: 'fixed', inset: 0, zIndex: 0 }}
      camera={{ fov: 55, near: 0.1, far: 600, position: [0, 4, 30] }}
      dpr={[1, getPreferredDevicePixelRatio()]}
      frameloop={active ? 'always' : 'demand'}
      resize={{ scroll: false, debounce: { resize: 150, scroll: 50 } }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
    >
      <Scene progress={progressRef} />
      <CanvasPerformanceGovernor active={active} />
    </Canvas>
  )
})

SchematicEngine.displayName = 'SchematicEngine'
export default SchematicEngine
