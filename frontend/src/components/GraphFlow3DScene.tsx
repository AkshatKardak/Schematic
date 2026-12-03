/**
 * GraphFlow3DScene.tsx — Graph-Driven 3D Interactive Stage Canvas (C3)
 * ───────────────────────────────────────────────────────────────────
 * Renders any system graph or stage sequence with:
 * 1. Sugiyama-style topological layered 3D layout.
 * 2. Dynamic camera tracking that orbits and frames the active stage.
 * 3. Protocol-colored conduits (#4CB8C4 HTTPS, #A67C3D gRPC, #6E8B5C SQL, #D97706 AMQP/Kafka).
 * 4. Animated traveling data packets at latency-derived speeds.
 * 5. Async buffer/queue indicator rings.
 * 6. Non-focused node dimming.
 * 7. Instant static render for prefers-reduced-motion.
 */

import { useMemo, useRef, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, Html } from '@react-three/drei'
import * as THREE from 'three'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta } from '../lib/motion'
import {
  computeSugiyamaLayout3D,
  deriveDynamicCameraKeyframes,
  getProtocolColor,
  getPacketSpeedFromLatency,
  isAsyncQueueProtocol,
  type GraphNodeInput,
  type GraphEdgeInput,
  type GraphStageInput,
} from '../lib/graphLayout3D'
import type { GraphEdge, GraphNode, Stage, StageConfig } from '../lib/types'

type PresentableStage = Stage | StageConfig | (Pick<Stage, 'id' | 'title' | 'description'> & Record<string, unknown>)

interface GraphFlow3DSceneProps {
  stages: PresentableStage[]
  activeIdx: number
  onSelectStage?: (idx: number) => void
  nodes?: GraphNode[]
  edges?: GraphEdge[]
}

function StageCameraController({
  targetPos,
  targetLookAt,
  reducedMotion,
}: {
  targetPos: THREE.Vector3
  targetLookAt: THREE.Vector3
  reducedMotion: boolean
}) {
  const { camera } = useThree()
  const curPos = useRef(targetPos.clone())
  const curTgt = useRef(targetLookAt.clone())
  const initialized = useRef(false)

  useFrame((_, rawDelta) => {
    if (reducedMotion) {
      camera.position.copy(targetPos)
      camera.lookAt(targetLookAt)
      return
    }

    const delta = clampFrameDelta(rawDelta)
    if (!initialized.current) {
      curPos.current.copy(targetPos)
      curTgt.current.copy(targetLookAt)
      initialized.current = true
    }

    curPos.current.lerp(targetPos, Math.min(1, delta * 5))
    curTgt.current.lerp(targetLookAt, Math.min(1, delta * 5))
    camera.position.copy(curPos.current)
    camera.lookAt(curTgt.current)
  })

  return null
}

function TravelingPacket({
  p1,
  p2,
  color,
  speed,
  reducedMotion,
}: {
  p1: [number, number, number]
  p2: [number, number, number]
  color: string
  speed: number
  reducedMotion: boolean
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const progressRef = useRef(0)
  const curve = useMemo(() => new THREE.LineCurve3(new THREE.Vector3(...p1), new THREE.Vector3(...p2)), [p1, p2])

  useFrame((_, rawDelta) => {
    if (!meshRef.current || reducedMotion) return
    const delta = clampFrameDelta(rawDelta)
    progressRef.current = (progressRef.current + delta * speed) % 1
    meshRef.current.position.copy(curve.getPoint(progressRef.current))
  })

  return (
    <mesh ref={meshRef} position={curve.getPoint(reducedMotion ? 0.5 : 0)}>
      <sphereGeometry args={[0.14, 12, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.5} roughness={0.2} />
    </mesh>
  )
}

export default function GraphFlow3DScene({ stages, activeIdx, onSelectStage, nodes, edges }: GraphFlow3DSceneProps) {
  const reducedMotion = useReducedMotion()

  // 1. Prioritize first-class graph nodes & edges; fall back to stages only for legacy scenes
  const { gNodes, gEdges, gStages } = useMemo(() => {
    if (nodes && nodes.length > 0) {
      const firstClassNodes: GraphNodeInput[] = nodes.map((n) => ({
        id: n.id,
        label: n.label,
        type: n.node_type,
      }))
      const firstClassEdges: GraphEdgeInput[] = (edges ?? []).map((e) => ({
        id: e.id,
        from: e.from_node_id,
        to: e.to_node_id,
        protocol: e.protocol,
        latencyMs: e.latency_ms,
        label: e.label ?? undefined,
      }))
      const firstClassStages: GraphStageInput[] = stages.map((st, idx) => ({
        id: ('id' in st && st.id) ? String(st.id) : `stage_${idx}`,
        title: st.title || `Stage ${idx + 1}`,
        description: st.description ?? undefined,
        focusNodeIds: ('focus_node_ids' in st && Array.isArray(st.focus_node_ids)) ? st.focus_node_ids : undefined,
      }))
      return { gNodes: firstClassNodes, gEdges: firstClassEdges, gStages: firstClassStages }
    }

    const rawNodes: GraphNodeInput[] = []
    const rawEdges: GraphEdgeInput[] = []
    const rawStages: GraphStageInput[] = []

    stages.forEach((st, idx) => {
      const id = ('id' in st && st.id) ? String(st.id) : `stage_${idx}`
      const title = st.title || `Stage ${idx + 1}`

      // Infer node type by position and title
      const titleLower = title.toLowerCase()
      let type = 'service'
      if (idx === 0 || titleLower.includes('client') || titleLower.includes('ingress') || titleLower.includes('edge')) {
        type = 'client'
      } else if (idx === stages.length - 1 || titleLower.includes('db') || titleLower.includes('storage') || titleLower.includes('database')) {
        type = 'database'
      } else if (titleLower.includes('queue') || titleLower.includes('kafka') || titleLower.includes('stream') || titleLower.includes('event')) {
        type = 'queue'
      }

      rawNodes.push({
        id,
        label: title,
        type,
        color: ('color' in st && typeof st.color === 'string') ? st.color : undefined,
      })

      rawStages.push({
        id,
        title,
        focusNodeIds: [id],
      })
    })

    // Infer connections sequentially between stages
    for (let i = 0; i < rawNodes.length - 1; i++) {
      const fromNode = rawNodes[i]
      const toNode = rawNodes[i + 1]
      let protocol = 'HTTPS'
      let latencyMs = 20

      if (toNode.type === 'database') {
        protocol = 'SQL'
        latencyMs = 45
      } else if (toNode.type === 'queue' || fromNode.type === 'queue') {
        protocol = 'AMQP'
        latencyMs = 6
      } else if (toNode.type === 'service' && fromNode.type === 'service') {
        protocol = 'gRPC'
        latencyMs = 10
      }

      rawEdges.push({
        from: fromNode.id,
        to: toNode.id,
        protocol,
        latencyMs,
      })
    }

    return { gNodes: rawNodes, gEdges: rawEdges, gStages: rawStages }
  }, [stages, nodes, edges])

  // 2. Compute Sugiyama 3D Layout & Dynamic Camera Keyframes
  const { layout, keyframes } = useMemo(() => {
    const res = computeSugiyamaLayout3D(gNodes, gEdges, {
      layerSpacing: 4.8,
      rankSpacing: 2.8,
      depthSpan: 2.5,
      primaryAxis: 'x',
    })
    const allNodeIds = gNodes.map((n) => n.id)
    const kfs = deriveDynamicCameraKeyframes(gStages, res.nodePositions, allNodeIds)
    return { layout: res, keyframes: kfs }
  }, [gNodes, gEdges, gStages])

  // Active keyframe camera coordinates
  const activeKeyframe = keyframes[Math.min(activeIdx, keyframes.length - 1)] || keyframes[0]
  const targetCamPos = activeKeyframe?.pos || new THREE.Vector3(0, 4, 12)
  const targetCamLook = activeKeyframe?.tgt || new THREE.Vector3(0, 0, 0)

  return (
    <Canvas
      frameloop={reducedMotion ? 'demand' : 'always'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 4, 12], fov: 48 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
    >
      <ambientLight intensity={0.65} />
      <directionalLight position={[10, 15, 10]} intensity={1.1} />
      <pointLight position={[0, 10, 5]} intensity={1.5} color="#4CB8C4" />

      {/* Grid Floor */}
      <gridHelper args={[40, 40, '#4CB8C4', '#1A334E']} position={[0, -2, 0]} />

      {/* Smooth Dynamic Camera Orbiting Active Stage */}
      <StageCameraController
        targetPos={targetCamPos}
        targetLookAt={targetCamLook}
        reducedMotion={reducedMotion}
      />

      {/* Sugiyama Positioned 3D Nodes */}
      {layout.nodes.map((node, i) => {
        const focusedSet = activeKeyframe?.focusNodeIds
        const isFocused = focusedSet && focusedSet.size > 0 ? focusedSet.has(node.id) : i === activeIdx
        const isDimmed = !isFocused

        return (
          <group
            key={node.id}
            position={node.pos}
            onClick={() => onSelectStage?.(i)}
          >
            {/* Outer Wireframe Cage */}
            <mesh>
              <boxGeometry args={[0.75, 0.75, 0.75]} />
              <meshBasicMaterial
                color={node.color}
                wireframe
                transparent
                opacity={isFocused ? 0.95 : 0.25}
              />
            </mesh>

            {/* Inner Core */}
            <mesh>
              <boxGeometry args={[0.45, 0.45, 0.45]} />
              <meshStandardMaterial
                color={node.color}
                emissive={node.color}
                emissiveIntensity={isFocused ? 1.5 : 0.15}
                roughness={0.2}
                metalness={0.8}
              />
            </mesh>

            {/* Focused Node Orbiting Ring */}
            {isFocused && (
              <mesh rotation={[Math.PI / 3, 0, 0]}>
                <torusGeometry args={[0.7, 0.03, 8, 24]} />
                <meshBasicMaterial color="#C9D6E3" transparent opacity={0.6} />
              </mesh>
            )}

            {/* 3D Billboard Label */}
            <Html position={[0, 0.85, 0]} center distanceFactor={12}>
              <div
                className={`pointer-events-none px-2 py-0.5 rounded border whitespace-nowrap transition-all duration-300 ${
                  isFocused
                    ? 'bg-blueprint-ink/90 border-signal-cyan text-signal-cyan shadow-[0_0_15px_rgba(76,184,196,0.5)]'
                    : 'bg-blueprint-ink/60 border-chalk-line/15 text-chalk-line/50 opacity-60'
                }`}
              >
                <div className="font-mono text-[8px] uppercase tracking-widest text-brass font-bold">
                  STAGE 0{i + 1}
                </div>
                <div className="font-display text-[10px] font-semibold text-chalk-line truncate max-w-[120px]">
                  {node.label}
                </div>
              </div>
            </Html>
          </group>
        )
      })}

      {/* Positioned Protocol Conduits, Packets & Async Queue Rings */}
      {layout.edges.map((edge, i) => {
        const mid: [number, number, number] = [
          (edge.p1[0] + edge.p2[0]) / 2,
          (edge.p1[1] + edge.p2[1]) / 2 + 0.08,
          (edge.p1[2] + edge.p2[2]) / 2,
        ]

        return (
          <group key={edge.id}>
            <Line
              points={[edge.p1, edge.p2]}
              color={edge.color}
              lineWidth={1.8}
              transparent
              opacity={0.75}
            />

            {/* Latency-Derived Traveling Packet */}
            <TravelingPacket
              p1={edge.p1}
              p2={edge.p2}
              color={edge.color}
              speed={edge.speed}
              reducedMotion={reducedMotion}
            />

            {/* Async Queue Indicator Ring */}
            {edge.isAsyncQueue && (
              <mesh position={mid} rotation={[Math.PI / 4, 0, 0]}>
                <torusGeometry args={[0.35, 0.04, 8, 20]} />
                <meshStandardMaterial color="#D97706" emissive="#D97706" emissiveIntensity={2.0} />
              </mesh>
            )}
          </group>
        )
      })}
    </Canvas>
  )
}
