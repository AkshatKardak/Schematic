/**
 * SchematicEngine.tsx — Luminous 3D Vector Topology & Storytelling Engine (C3)
 * ─────────────────────────────────────────────────────────────────────────────
 * Complete graph-driven 3D flow & animation engine:
 * 1. Sugiyama-style topological layered layout in 3D:
 *    - Ingress depth layer assignment, barycentre crossing minimization, 3D curved coordinates.
 * 2. Dynamic camera keyframe path derived from stages and focus_node_ids:
 *    - Smooth orbital vantage tracking of active stage focus nodes.
 * 3. Packets along edges:
 *    - 1 per edge, speed inversely proportional to latency.
 *    - Protocol colors: #4CB8C4 (HTTPS), #A67C3D (gRPC), #6E8B5C (SQL), #D97706 (AMQP/Kafka).
 * 4. Async buffer/queue indicator:
 *    - Amber pulsing ring badge on AMQP/Kafka conduits.
 * 5. Dim non-focused nodes:
 *    - Nodes outside active stage focus are dimmed (opacity 0.22, emissive 0.15).
 * 6. prefers-reduced-motion:
 *    - Renders static state immediately with 0 animation.
 */

import { useRef, useEffect, useMemo, useState, forwardRef, useImperativeHandle, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta } from '../lib/motion'
import { setEngineProgress } from '../lib/engineProgress'
import {
  computeSugiyamaLayout3D,
  deriveDynamicCameraKeyframes,
  type GraphNodeInput,
  type GraphEdgeInput,
  type GraphStageInput,
  type PositionedNode,
  type PositionedEdge,
  type CameraKeyframe,
  PROTOCOL_COLORS,
} from '../lib/graphLayout3D'

gsap.registerPlugin(ScrollTrigger)

// ─── Color Palette ─────────────────────────────────────────────
const C = {
  ink:       new THREE.Color('#060E18'),
  grid:      new THREE.Color('#0D2640'),
  wire:      new THREE.Color('#1A4A6E'),
  cyan:      new THREE.Color('#4CB8C4'),
  gold:      new THREE.Color('#A67C3D'),
  emerald:   new THREE.Color('#6E8B5C'),
  amber:     new THREE.Color('#D97706'),
  chalk:     new THREE.Color('#C9D6E3'),
  coral:     new THREE.Color('#D9415D'),
}

// ─── Default Production System Graph ───────────────────────────
const DEFAULT_SYSTEM_NODES: GraphNodeInput[] = [
  { id: 'n_ingress',   label: 'API GATEWAY',             sublabel: 'Ingress & TLS Handshake',            type: 'gateway',  color: '#4CB8C4', size: 1.8 },
  { id: 'n_alerts',    label: 'AUTONOMOUS ALERTS',       sublabel: 'Zero-Rule Anomaly Sentry',           type: 'service',  color: '#D9415D', size: 1.5 },
  { id: 'n_chat',      label: 'CONVERSATIONAL AI',       sublabel: 'Natural Language AST',               type: 'service',  color: '#A67C3D', size: 1.5 },
  { id: 'n_chaos',     label: 'RESILIENCE & CHAOS DECK', sublabel: 'Surge & Circuit Breaker Simulation', type: 'queue',    color: '#D97706', size: 1.6 },
  { id: 'n_compiler',  label: 'MARKDOWN COMPILER',       sublabel: 'Docs-as-Code Scene AST',             type: 'service',  color: '#4CB8C4', size: 1.5 },
  { id: 'n_present',   label: 'SPATIAL PRESENTATION',    sublabel: '1-Click Share & VR Embed',           type: 'gateway',  color: '#A67C3D', size: 1.8 },
  { id: 'n_database',  label: 'VECTOR & SQL CLUSTER',    sublabel: 'Distributed State Finality',         type: 'database', color: '#6E8B5C', size: 1.5 },
  { id: 'n_cdn',       label: 'EDGE CDN MESH',           sublabel: 'Global Low-Latency Cache',           type: 'cache',    color: '#4CB8C4', size: 1.4 },
]

const DEFAULT_SYSTEM_EDGES: GraphEdgeInput[] = [
  { from: 'n_ingress',  to: 'n_alerts',   protocol: 'HTTPS', latencyMs: 18, label: 'Telemetry Stream' },
  { from: 'n_ingress',  to: 'n_chat',     protocol: 'HTTPS', latencyMs: 22, label: 'User AST Query' },
  { from: 'n_alerts',   to: 'n_chaos',    protocol: 'AMQP',  latencyMs: 6,  label: 'Kafka Anomaly Event' },
  { from: 'n_chat',     to: 'n_compiler', protocol: 'gRPC',  latencyMs: 8,  label: 'Parsed Scene AST' },
  { from: 'n_chaos',    to: 'n_present',  protocol: 'AMQP',  latencyMs: 10, label: 'Kafka Resilient Stream' },
  { from: 'n_compiler', to: 'n_present',  protocol: 'gRPC',  latencyMs: 12, label: 'Compiled 3D Keyframes' },
  { from: 'n_present',  to: 'n_database', protocol: 'SQL',   latencyMs: 50, label: 'PostgreSQL ACID Commit' },
  { from: 'n_present',  to: 'n_cdn',      protocol: 'HTTPS', latencyMs: 2,  label: 'Edge Cache Invalidation' },
  { from: 'n_alerts',   to: 'n_compiler', protocol: 'gRPC',  latencyMs: 15, label: 'Topology Metadata' },
  { from: 'n_chat',     to: 'n_chaos',    protocol: 'AMQP',  latencyMs: 7,  label: 'Chaos Injection Event' },
  { from: 'n_database', to: 'n_cdn',      protocol: 'SQL',   latencyMs: 25, label: 'CDC Cache Sync' },
]

const DEFAULT_SYSTEM_STAGES: GraphStageInput[] = [
  { title: 'Ingress & TLS Handshake',            focusNodeIds: ['n_ingress'] },
  { title: 'Autonomous Anomaly Sentry',          focusNodeIds: ['n_alerts'] },
  { title: 'Natural Language AST Interrogation', focusNodeIds: ['n_chat'] },
  { title: 'Surge & Resilience Chaos Deck',      focusNodeIds: ['n_chaos'] },
  { title: 'Markdown 3D Scene Compiler',         focusNodeIds: ['n_compiler'] },
  { title: 'Spatial 3D Presentation & Embed',    focusNodeIds: ['n_present'] },
  { title: 'Persistent Storage & Edge CDN',      focusNodeIds: ['n_database', 'n_cdn'] },
]

// Backwards-compatible export types and constants
export interface TopologyNodeData {
  id: string
  label: string
  sublabel: string
  type: string
  pos: [number, number, number]
  color: string
  size: number
}

// Compute baseline Sugiyama layout for default exports
const baselineLayout = computeSugiyamaLayout3D(DEFAULT_SYSTEM_NODES, DEFAULT_SYSTEM_EDGES, {
  layerSpacing: 18,
  rankSpacing: 4.8,
  depthSpan: 6.5,
  primaryAxis: 'z',
})

export const TOPOLOGY_NODES: TopologyNodeData[] = baselineLayout.nodes.map((n) => ({
  id: n.id,
  label: n.label,
  sublabel: n.sublabel || '',
  type: n.type || 'service',
  pos: n.pos,
  color: n.color,
  size: n.size,
}))

export const TOPOLOGY_CONDUITS: [number, number][] = DEFAULT_SYSTEM_EDGES.map((e) => {
  const fromIdx = TOPOLOGY_NODES.findIndex((n) => n.id === e.from)
  const toIdx = TOPOLOGY_NODES.findIndex((n) => n.id === e.to)
  return [Math.max(0, fromIdx), Math.max(0, toIdx)]
})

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
interface ProjectedNodeScreenInfo {
  id: string
  ndcX: number
  ndcY: number
  screenX: number
  screenY: number
  radiusPx: number
}

declare global {
  interface Window {
    __SCHEMATIC_PROJECTED_NODES__?: ProjectedNodeScreenInfo[]
  }
}

function CameraController({
  progress,
  camPosCurve,
  camTgtCurve,
  keyframeCount,
  nodes,
  reducedMotion,
}: {
  progress: React.MutableRefObject<number>
  camPosCurve: THREE.CatmullRomCurve3
  camTgtCurve: THREE.CatmullRomCurve3
  keyframeCount: number
  nodes: PositionedNode[]
  reducedMotion: boolean
}) {
  const { camera, size } = useThree()
  const curPos = useRef(new THREE.Vector3())
  const curTgt = useRef(new THREE.Vector3())
  const targetPos = useRef(new THREE.Vector3())
  const targetTgt = useRef(new THREE.Vector3())
  const projVec = useRef(new THREE.Vector3())
  const projEdgeVec = useRef(new THREE.Vector3())
  const camRightVec = useRef(new THREE.Vector3())
  const forwardVec = useRef(new THREE.Vector3())
  const worldUp = useRef(new THREE.Vector3(0, 1, 0))
  const initialized = useRef(false)
  const projectedBuffer = useRef<ProjectedNodeScreenInfo[]>([])

  // Pre-size projected node metadata array once per node set (zero per-frame allocations)
  useEffect(() => {
    projectedBuffer.current = nodes.map((n) => ({
      id: n.id,
      ndcX: 0,
      ndcY: 0,
      screenX: 0,
      screenY: 0,
      radiusPx: 0,
    }))
    if (typeof window !== 'undefined') {
      window.__SCHEMATIC_PROJECTED_NODES__ = projectedBuffer.current
    }
  }, [nodes])

  useFrame((state, rawDelta) => {
    const delta = clampFrameDelta(rawDelta)
    const effectiveProgress = reducedMotion ? 1.0 : progress.current
    const easedT = getSegmentEasedProgress(effectiveProgress, keyframeCount)

    camPosCurve.getPoint(easedT, targetPos.current)
    camTgtCurve.getPoint(easedT, targetTgt.current)

    if (reducedMotion) {
      curPos.current.copy(targetPos.current)
      curTgt.current.copy(targetTgt.current)
      camera.position.copy(curPos.current)
      camera.lookAt(curTgt.current)
    } else {
      // Subtle pointer parallax offset
      const mouseX = state.pointer.x * 1.2
      const mouseY = state.pointer.y * 1.2

      targetPos.current.x += mouseX
      targetPos.current.y += mouseY
      targetTgt.current.x += mouseX * 0.25
      targetTgt.current.y += mouseY * 0.25

      if (!initialized.current) {
        curPos.current.copy(targetPos.current)
        curTgt.current.copy(targetTgt.current)
        initialized.current = true
      }

      // Smooth following with power2.inOut damping
      curPos.current.lerp(targetPos.current, Math.min(1, delta * 6))
      curTgt.current.lerp(targetTgt.current, Math.min(1, delta * 6))
      camera.position.copy(curPos.current)
      camera.lookAt(curTgt.current)
    }

    camera.updateMatrixWorld()
    forwardVec.current.subVectors(curTgt.current, camera.position).normalize()
    camRightVec.current.crossVectors(forwardVec.current, worldUp.current)
    if (camRightVec.current.lengthSq() < 1e-6) camRightVec.current.set(1, 0, 0)
    else camRightVec.current.normalize()

    const buf = projectedBuffer.current
    for (let i = 0; i < nodes.length && i < buf.length; i++) {
      const n = nodes[i]
      projVec.current.set(n.pos[0], n.pos[1], n.pos[2]).project(camera)
      projEdgeVec.current
        .set(n.pos[0], n.pos[1], n.pos[2])
        .addScaledVector(camRightVec.current, n.size * 1.15)
        .project(camera)

      const sx = (projVec.current.x * 0.5 + 0.5) * size.width
      const sy = (-projVec.current.y * 0.5 + 0.5) * size.height
      const edgeSx = (projEdgeVec.current.x * 0.5 + 0.5) * size.width

      buf[i].ndcX = projVec.current.x
      buf[i].ndcY = projVec.current.y
      buf[i].screenX = sx
      buf[i].screenY = sy
      buf[i].radiusPx = Math.abs(edgeSx - sx)
    }
  })

  return null
}

// ─────────────────────────────────────────────────────────────
// Background Nebula Dust Particles
// ─────────────────────────────────────────────────────────────
function BackgroundParticles({
  reducedMotion,
  particleCount,
}: {
  reducedMotion: boolean
  particleCount: number
}) {
  const ref = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const arr = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      arr[i * 3 + 0] = (Math.random() - 0.5) * 450
      arr[i * 3 + 1] = (Math.random() - 0.5) * 200
      arr[i * 3 + 2] = -(Math.random() * 250) + 20
    }
    return arr
  }, [particleCount])

  useFrame((_, rawDelta) => {
    if (!ref.current || reducedMotion) return
    const delta = clampFrameDelta(rawDelta)
    ref.current.rotation.y += delta * 0.04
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
function FloorCoordinateGrid({ reducedMotion }: { reducedMotion: boolean }) {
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
    if (reducedMotion) return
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
// Glowing Solid & Wireframe 3D Nodes with Stage Focus Dimming
// ─────────────────────────────────────────────────────────────
function LuminousTopologyNodes({
  nodes,
  keyframes,
  progress,
  reducedMotion,
}: {
  nodes: PositionedNode[]
  keyframes: CameraKeyframe[]
  progress: React.MutableRefObject<number>
  reducedMotion: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }, rawDelta) => {
    if (!groupRef.current) return
    const delta = clampFrameDelta(rawDelta)
    const time = clock.elapsedTime

    // Determine current active stage index from scroll progress
    const numSegments = Math.max(1, keyframes.length - 1)
    const stageIdx = Math.min(Math.floor(progress.current * numSegments), numSegments - 1)
    const activeKeyframe = keyframes[stageIdx]
    const focusIds = activeKeyframe?.focusNodeIds

    groupRef.current.children.forEach((child, i) => {
      const node = nodes[i]
      if (!node) return

      const isFocused = !focusIds || focusIds.size === 0 || focusIds.has(node.id)

      if (!reducedMotion) {
        // Gentle floating animation
        child.position.y = node.pos[1] + (isFocused ? Math.sin(time * 1.5 + i * 1.1) * 0.35 : 0)
        // Idle rotation: 0.06 rad/s
        child.rotation.y += delta * 0.06
        child.rotation.x = Math.sin(time * 0.8 + i) * 0.15

        const pulseScale = isFocused ? (1 + Math.sin(time * 2 + i * 1.5) * 0.04) : 0.85
        child.scale.setScalar(pulseScale)
      } else {
        child.position.y = node.pos[1]
        child.scale.setScalar(isFocused ? 1.0 : 0.85)
      }

      // Dim non-focused nodes (adjust child meshes opacity & emissive)
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material) {
          const mat = obj.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial
          if ('emissiveIntensity' in mat) {
            mat.emissiveIntensity = isFocused ? 1.4 : 0.2
          }
          if ('opacity' in mat) {
            mat.opacity = isFocused ? 0.75 : 0.2
          }
        }
      })
    })
  })

  return (
    <group ref={groupRef}>
      {nodes.map((n) => (
        <group key={n.id} position={n.pos}>
          {/* Inner Solid Luminous Core */}
          <mesh>
            <sphereGeometry args={[n.size * 0.55, 24, 24]} />
            <meshStandardMaterial
              color={n.color}
              emissive={n.color}
              emissiveIntensity={1.4}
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
// Luminous Animated Conduits with Protocol Colors & Async Queues
// ─────────────────────────────────────────────────────────────
function LuminousConduits({
  edges,
  reducedMotion,
}: {
  edges: PositionedEdge[]
  reducedMotion: boolean
}) {
  const edgeData = useMemo(() => {
    return edges.map((e) => {
      const pA = new THREE.Vector3(...e.p1)
      const pB = new THREE.Vector3(...e.p2)
      const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5)
      const geo = new THREE.BufferGeometry().setFromPoints([pA, pB])
      return {
        geo,
        mid,
        color: new THREE.Color(e.color),
        isAsyncQueue: e.isAsyncQueue,
      }
    })
  }, [edges])

  const ringGroupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }, rawDelta) => {
    if (!ringGroupRef.current || reducedMotion) return
    const delta = clampFrameDelta(rawDelta)
    const time = clock.elapsedTime

    ringGroupRef.current.children.forEach((ring, idx) => {
      ring.rotation.z += delta * 0.8
      const s = 1.0 + Math.sin(time * 3 + idx) * 0.2
      ring.scale.set(s, s, s)
    })
  })

  return (
    <group>
      {edgeData.map((e, i) => (
        <group key={`conduit-${i}`}>
          {/* Protocol-colored conduit line */}
          {/* @ts-ignore */}
          <line geometry={e.geo}>
            {/* @ts-ignore */}
            <lineBasicMaterial color={e.color} transparent opacity={0.75} linewidth={2} />
          </line>

          {/* Async Buffer / Queue Indicator Ring */}
          {e.isAsyncQueue && (
            <group ref={ringGroupRef}>
              <mesh position={e.mid} rotation={[Math.PI / 4, 0, 0]}>
                <torusGeometry args={[0.65, 0.06, 8, 24]} />
                <meshStandardMaterial
                  color={C.amber}
                  emissive={C.amber}
                  emissiveIntensity={2.0}
                  roughness={0.2}
                />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
// Pulsing Luminous Data Packets (Latency-Derived Speeds & Protocol Colors)
// ─────────────────────────────────────────────────────────────
function DataPackets({
  edges,
  reducedMotion,
}: {
  edges: PositionedEdge[]
  reducedMotion: boolean
}) {
  const meshRefs = useRef<(THREE.Mesh | null)[]>([])
  const tmpPacketPos = useRef(new THREE.Vector3())

  const packetPaths = useMemo(() => {
    return edges.map((e, i) => {
      const pA = new THREE.Vector3(...e.p1)
      const pB = new THREE.Vector3(...e.p2)
      return {
        curve: new THREE.LineCurve3(pA, pB),
        speed: e.speed, // Inversely proportional to latency
        progress: (i * 0.17) % 1,
        color: new THREE.Color(e.color),
      }
    })
  }, [edges])

  useFrame((_, rawDelta) => {
    if (reducedMotion) return
    const delta = clampFrameDelta(rawDelta)
    packetPaths.forEach((p, i) => {
      const mesh = meshRefs.current[i]
      if (!mesh) return
      p.progress = (p.progress + delta * p.speed) % 1
      p.curve.getPoint(p.progress, tmpPacketPos.current)
      mesh.position.copy(tmpPacketPos.current)
    })
  })

  return (
    <group>
      {packetPaths.map((p, i) => (
        <mesh
          key={`pkt-${i}`}
          ref={(el) => { meshRefs.current[i] = el }}
          position={p.curve.getPoint(reducedMotion ? 0.5 : p.progress)}
        >
          <sphereGeometry args={[0.24, 14, 14]} />
          <meshStandardMaterial
            color={p.color}
            emissive={p.color}
            emissiveIntensity={2.5}
            roughness={0.15}
          />
        </mesh>
      ))}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
// Master 3D Scene Root
// ─────────────────────────────────────────────────────────────
function MasterScene({
  progress,
  nodes,
  edges,
  keyframes,
  particleCount,
  reducedMotion,
}: {
  progress: React.MutableRefObject<number>
  nodes: PositionedNode[]
  edges: PositionedEdge[]
  keyframes: CameraKeyframe[]
  particleCount: number
  reducedMotion: boolean
}) {
  const { scene } = useThree()

  useEffect(() => {
    scene.background = C.ink
    scene.fog = new THREE.FogExp2(C.ink, 0.01)
  }, [scene])

  const { camPosCurve, camTgtCurve } = useMemo(() => {
    const posCurve = new THREE.CatmullRomCurve3(keyframes.map((k) => k.pos), false, 'catmullrom', 0.5)
    const tgtCurve = new THREE.CatmullRomCurve3(keyframes.map((k) => k.tgt), false, 'catmullrom', 0.5)
    return { camPosCurve: posCurve, camTgtCurve: tgtCurve }
  }, [keyframes])

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[10, 20, 15]} intensity={1.2} color={C.chalk} />
      <pointLight position={[0, 15, 10]} intensity={2.0} color={C.cyan} />

      <BackgroundParticles reducedMotion={reducedMotion} particleCount={particleCount} />
      <FloorCoordinateGrid reducedMotion={reducedMotion} />
      <LuminousTopologyNodes
        nodes={nodes}
        keyframes={keyframes}
        progress={progress}
        reducedMotion={reducedMotion}
      />
      <LuminousConduits edges={edges} reducedMotion={reducedMotion} />
      <DataPackets edges={edges} reducedMotion={reducedMotion} />

      <CameraController
        progress={progress}
        camPosCurve={camPosCurve}
        camTgtCurve={camTgtCurve}
        keyframeCount={keyframes.length}
        nodes={nodes}
        reducedMotion={reducedMotion}
      />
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

// ─────────────────────────────────────────────────────────────
// Public SchematicEngine Component
// ─────────────────────────────────────────────────────────────
export interface SchematicEngineProps {
  onReady?: () => void
  nodes?: GraphNodeInput[]
  edges?: GraphEdgeInput[]
  stages?: GraphStageInput[]
}

export interface SchematicEngineHandle {
  progress: React.MutableRefObject<number>
}

const SchematicEngine = forwardRef<SchematicEngineHandle, SchematicEngineProps>((props, ref) => {
  const { onReady, nodes: propNodes, edges: propEdges, stages: propStages } = props
  const progressRef = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const active = useEngineViewport(containerRef)
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)

  useImperativeHandle(ref, () => ({ progress: progressRef }))

  // Compute Sugiyama Layout & Corridor-Safe Dynamic Camera Keyframes
  const { positionedNodes, positionedEdges, keyframes } = useMemo(() => {
    const rawNodes = propNodes || DEFAULT_SYSTEM_NODES
    const rawEdges = propEdges || DEFAULT_SYSTEM_EDGES
    const allNodeIds = rawNodes.map((n) => n.id)
    const rawStages = propStages || [
      { title: 'Hero System Overview', focusNodeIds: allNodeIds },
      ...DEFAULT_SYSTEM_STAGES,
    ]

    const layout = computeSugiyamaLayout3D(rawNodes, rawEdges, {
      layerSpacing: 18,
      rankSpacing: 4.8,
      depthSpan: 6.5,
      primaryAxis: 'z',
    })

    const kfs = deriveDynamicCameraKeyframes(rawStages, layout.nodePositions, allNodeIds, {
      corridor: isMobile
        ? undefined
        : {
            occupiedSide: 'left',
            minNdcX: 0.08,
            fovDeg: 52,
            aspects: [1.6, 16 / 9],
          },
    })

    return {
      positionedNodes: layout.nodes,
      positionedEdges: layout.edges,
      keyframes: kfs,
    }
  }, [propNodes, propEdges, propStages, isMobile])

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768)
      ScrollTrigger.refresh()
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    // prefers-reduced-motion: disable ALL scroll animation and render final composed frame immediately
    if (reducedMotion) {
      progressRef.current = 1.0
      setEngineProgress(1.0)
      return
    }

    const context = gsap.context(() => {
      // One document-wide ScrollTrigger driving normalized 0 -> 1 progress across the entire page
      ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2,
        onUpdate: (self) => {
          progressRef.current = self.progress
          setEngineProgress(self.progress)
        },
      })
    })

    // Refresh ScrollTrigger once fonts and images settle so total document height matches
    let cancelled = false
    const onSettled = () => {
      if (!cancelled) ScrollTrigger.refresh()
    }
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(onSettled).catch(() => undefined)
    }
    window.addEventListener('load', onSettled)

    return () => {
      cancelled = true
      window.removeEventListener('load', onSettled)
      // Globally killing every ScrollTrigger instance is forbidden here because
      // sibling sections or route components own their own triggers; context.revert()
      // safely tears down only the triggers created inside this gsap.context.
      context.revert()
    }
  }, [reducedMotion])

  const isLowTier = isMobile || reducedMotion
  const particleCount = isLowTier ? 150 : 750
  const initialCamPos: [number, number, number] = keyframes[0]
    ? [keyframes[0].pos.x, keyframes[0].pos.y, keyframes[0].pos.z]
    : [0, 5, 26]

  return (
    <div ref={containerRef} className="fixed inset-0 z-0" data-testid="schematic-engine-canvas">
      <Canvas
        camera={{ fov: 52, near: 0.1, far: 500, position: initialCamPos }}
        dpr={isLowTier ? [1, 1] : [1, 1.5]}
        frameloop={reducedMotion ? 'demand' : active ? 'always' : 'demand'}
        resize={{ scroll: false, debounce: { resize: 120, scroll: 40 } }}
        gl={{ antialias: !isLowTier, alpha: false, powerPreference: 'high-performance' }}
        onCreated={() => onReady?.()}
      >
        <MasterScene
          progress={progressRef}
          nodes={positionedNodes}
          edges={positionedEdges}
          keyframes={keyframes}
          particleCount={particleCount}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  )
})

SchematicEngine.displayName = 'SchematicEngine'
export default SchematicEngine
