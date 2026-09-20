/**
 * SchematicEngine.tsx — Luminous 3D Vector Topology & Storytelling Engine
 * ───────────────────────────────────────────────────────────────────────
 * Renders glowing 3D node clusters, animated energy conduit lines,
 * traveling light packets, orbiting telemetry rings, and dynamic spatial
 * camera interpolation along Catmull-Rom splines as the user scrolls.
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

// ─── High-Tech Node Definitions in 3D Space ────────────────────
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
  { id: 'n_ingress',   label: 'API GATEWAY',           sublabel: 'Ingress & TLS Handshake',  type: 'gateway',    pos: [0,    2,   8],   color: '#4CB8C4', size: 1.8 },
  { id: 'n_alerts',    label: 'AUTONOMOUS ALERTS',     sublabel: 'Zero-Rule Anomaly Sentry', type: 'alert',      pos: [-14,  5,  -12], color: '#D9415D', size: 1.5 },
  { id: 'n_chat',      label: 'CONVERSATIONAL AI',     sublabel: 'Natural Language AST',     type: 'chat',       pos: [14,   2,  -16], color: '#A67C3D', size: 1.5 },
  { id: 'n_chaos',     label: 'RESILIENCE & CHAOS DECK', sublabel: 'Surge & Circuit Breaker Simulation', type: 'chaos', pos: [-10,  7,  -36], color: '#C99A52', size: 1.6 },
  { id: 'n_compiler',  label: 'MARKDOWN COMPILER',     sublabel: 'Docs-as-Code Scene AST',   type: 'compiler',   pos: [12,  -1,  -42], color: '#4CB8C4', size: 1.5 },
  { id: 'n_present',   label: 'SPATIAL PRESENTATION',  sublabel: '1-Click Share & VR Embed', type: 'present',    pos: [0,    9,  -62], color: '#A67C3D', size: 1.8 },
  { id: 'n_database',  label: 'VECTOR & SQL CLUSTER',  sublabel: 'Distributed State finality',type: 'database',  pos: [-18, -2,  -70], color: '#C9D6E3', size: 1.4 },
  { id: 'n_cdn',       label: 'EDGE CDN MESH',         sublabel: 'Global Low-Latency Cache', type: 'cache',     pos: [18,   4,  -74], color: '#4CB8C4', size: 1.4 },
]

export const TOPOLOGY_CONDUITS: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [5, 6], [5, 7], [1, 4], [2, 3], [6, 7]
]

// ─── Camera Catmull-Rom Keyframe Coordinates ───────────────────
const CAM_KEYFRAMES: { pos: THREE.Vector3; tgt: THREE.Vector3 }[] = [
  { pos: new THREE.Vector3(0,   5,  26), tgt: new THREE.Vector3(0,   2,   8) }, // 0: Hero Ingress
  { pos: new THREE.Vector3(-10, 7,   8), tgt: new THREE.Vector3(-14, 5, -12) }, // 1: Alerts Node
  { pos: new THREE.Vector3(10,  4,   4), tgt: new THREE.Vector3(14,  2, -16) }, // 2: Conversational Chat
  { pos: new THREE.Vector3(-6,  9, -16), tgt: new THREE.Vector3(-10, 7, -36) }, // 3: Coding Agents
  { pos: new THREE.Vector3(8,   2, -22), tgt: new THREE.Vector3(12, -1, -42) }, // 4: Markdown Compiler
  { pos: new THREE.Vector3(0,  12, -40), tgt: new THREE.Vector3(0,   9, -62) }, // 5: Presentation & Embed
  { pos: new THREE.Vector3(0,  32, -45), tgt: new THREE.Vector3(0,   0, -50) }, // 6: High Altitude Cluster Overview
]

const camPosCurve = new THREE.CatmullRomCurve3(CAM_KEYFRAMES.map((k) => k.pos), false, 'catmullrom', 0.5)
const camTgtCurve = new THREE.CatmullRomCurve3(CAM_KEYFRAMES.map((k) => k.tgt), false, 'catmullrom', 0.5)

// ─────────────────────────────────────────────────────────────
// 3D Camera Controller
// ─────────────────────────────────────────────────────────────
function CameraController({ progress }: { progress: React.MutableRefObject<number> }) {
  const { camera } = useThree()
  const curPos = useRef(new THREE.Vector3(0, 5, 26))
  const curTgt = useRef(new THREE.Vector3(0, 2, 8))
  const targetPos = useRef(new THREE.Vector3())
  const targetTgt = useRef(new THREE.Vector3())

  useFrame((state) => {
    const t = Math.max(0, Math.min(0.9999, progress.current))
    camPosCurve.getPoint(t, targetPos.current)
    camTgtCurve.getPoint(t, targetTgt.current)

    // Interactive mouse pointer parallax
    const mouseX = state.pointer.x * 2.5
    const mouseY = state.pointer.y * 2.5

    targetPos.current.x += mouseX
    targetPos.current.y += mouseY
    targetTgt.current.x += mouseX * 0.4
    targetTgt.current.y += mouseY * 0.4

    curPos.current.lerp(targetPos.current, 0.08)
    curTgt.current.lerp(targetTgt.current, 0.08)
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
  const count = 900
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 0] = (Math.random() - 0.5) * 450
      arr[i * 3 + 1] = (Math.random() - 0.5) * 200
      arr[i * 3 + 2] = -(Math.random() * 250) + 20
    }
    return arr
  }, [])

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.elapsedTime * 0.008
      ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.004) * 0.02
    }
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
        
        // Concentric radar sweep line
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

  useFrame(({ clock }) => {
    gridMat.uniforms.uTime.value = clock.elapsedTime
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
// Glowing Solid & Wireframe 3D Nodes
// ─────────────────────────────────────────────────────────────
function LuminousTopologyNodes({ progress }: { progress: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const time = clock.elapsedTime
    const v = progress.current

    groupRef.current.children.forEach((child, i) => {
      const node = TOPOLOGY_NODES[i]
      if (!node) return

      // Gentle floating animation
      child.position.y = node.pos[1] + Math.sin(time * 1.5 + i * 1.1) * 0.35
      child.rotation.y = time * 0.6 + i * 0.4
      child.rotation.x = Math.sin(time * 0.8 + i) * 0.2

      // Node scale response
      const s = 1 + Math.sin(time * 2 + i * 1.5) * 0.05
      child.scale.setScalar(s)
    })
  })

  return (
    <group ref={groupRef}>
      {TOPOLOGY_NODES.map((n, i) => (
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

          {/* Outer Rotating Holographic Wireframe Shell */}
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

          {/* Node Point Light for Local Illumination */}
          <pointLight color={n.color} intensity={1.8} distance={15} />
        </group>
      ))}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
// Luminous Animated Conduits (Connecting Cables with Glow)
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
          {/* Main Glowing Conduit Line */}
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
// Pulsing Luminous Data Packets (Traveling between nodes)
// ─────────────────────────────────────────────────────────────
function DataPackets() {
  const packetCount = 14
  const meshRefs = useRef<(THREE.Mesh | null)[]>([])

  const conduits = useMemo(() => {
    return Array.from({ length: packetCount }, (_, i) => {
      const conduitIdx = i % TOPOLOGY_CONDUITS.length
      const [fromIdx, toIdx] = TOPOLOGY_CONDUITS[conduitIdx]
      const pA = new THREE.Vector3(...TOPOLOGY_NODES[fromIdx].pos)
      const pB = new THREE.Vector3(...TOPOLOGY_NODES[toIdx].pos)
      return {
        curve: new THREE.LineCurve3(pA, pB),
        speed: 0.18 + Math.random() * 0.15,
        offset: (i / packetCount),
        color: i % 2 === 0 ? C.packet : C.gold,
      }
    })
  }, [packetCount])

  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    conduits.forEach((c, i) => {
      const mesh = meshRefs.current[i]
      if (!mesh) return
      const progress = ((time * c.speed + c.offset) % 1)
      const point = c.curve.getPoint(progress)
      mesh.position.copy(point)
    })
  })

  return (
    <group>
      {conduits.map((c, i) => (
        <mesh
          key={i}
          ref={(el) => (meshRefs.current[i] = el)}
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
      <LuminousTopologyNodes progress={progress} />
      <LuminousConduits />
      <DataPackets />

      <CameraController progress={progress} />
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
          scrub: 1.1,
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
      camera={{ fov: 52, near: 0.1, far: 500, position: [0, 5, 26] }}
      dpr={[1, getPreferredDevicePixelRatio()]}
      resize={{ scroll: false, debounce: { resize: 120, scroll: 40 } }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <MasterScene progress={progressRef} />
    </Canvas>
  )
})

SchematicEngine.displayName = 'SchematicEngine'
export default SchematicEngine

