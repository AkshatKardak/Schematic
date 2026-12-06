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

import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, Html } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta } from '../lib/motion'
import {
  computeOpeningPlan,
  getActorReveal,
  getLinkReveal,
  getOpeningCameraSwoop,
  type OpeningPlan,
} from '../lib/openingAssembly'
import { detectPerformanceTier, TIER_CONFIGS } from '../three/performanceTier'
import {
  resolveActorKind,
  resolveChapterAction,
  computeActionTransform,
  type ActorKind,
  type ChapterAction,
  type ActionTransformState,
} from '../lib/storyMotion'
import { ActorSculpture } from './three/ActorMesh'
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

const tempViewerVecA = new THREE.Vector3()

function StageCameraController({
  keyframes,
  activeIdx,
  targetPos,
  targetLookAt,
  reducedMotion,
  openingPlan,
  assemblyStateRef,
}: {
  keyframes: { pos: THREE.Vector3; tgt: THREE.Vector3 }[]
  activeIdx: number
  targetPos: THREE.Vector3
  targetLookAt: THREE.Vector3
  reducedMotion: boolean
  openingPlan: OpeningPlan
  assemblyStateRef: React.MutableRefObject<{ elapsed: number; skipped: boolean }>
}) {
  const { camera } = useThree()
  const curPos = useRef(targetPos.clone())
  const curTgt = useRef(targetLookAt.clone())
  const initialized = useRef(false)

  const pathSpline = useMemo(() => {
    if (!keyframes || keyframes.length < 2) return null
    return new THREE.CatmullRomCurve3(keyframes.map((k) => k.pos.clone()))
  }, [keyframes])

  const progressRef = useRef(keyframes.length > 1 ? Math.min(1, Math.max(0, activeIdx / (keyframes.length - 1))) : 0)

  useFrame((_, rawDelta) => {
    if (reducedMotion) {
      assemblyStateRef.current.skipped = true
      camera.position.copy(targetPos)
      camera.lookAt(targetLookAt)
      return
    }

    const delta = clampFrameDelta(rawDelta)
    if (!assemblyStateRef.current.skipped) {
      assemblyStateRef.current.elapsed += delta
    }

    if (!initialized.current) {
      curPos.current.copy(targetPos).add(tempViewerVecA.set(0, 2.4, 3.8))
      curTgt.current.copy(targetLookAt)
      initialized.current = true
    }

    const swoop = getOpeningCameraSwoop(
      assemblyStateRef.current.elapsed,
      openingPlan,
      reducedMotion,
      assemblyStateRef.current.skipped
    )

    if (swoop.active) {
      tempViewerVecA.set(
        targetPos.x,
        targetPos.y + 2.4 * (1 - swoop.swoopT),
        targetPos.z + 3.8 * (1 - swoop.swoopT)
      )
      curPos.current.lerp(tempViewerVecA, Math.min(1, delta * 6))
    } else if (pathSpline && keyframes.length > 1) {
      const targetU = Math.min(1, Math.max(0, activeIdx / (keyframes.length - 1)))
      progressRef.current += (targetU - progressRef.current) * Math.min(1, delta * 3.5)
      pathSpline.getPointAt(progressRef.current, tempViewerVecA)
      curPos.current.lerp(tempViewerVecA, Math.min(1, delta * 5))
    } else {
      curPos.current.lerp(targetPos, Math.min(1, delta * 5))
    }

    curTgt.current.lerp(targetLookAt, Math.min(1, delta * 5))
    camera.position.copy(curPos.current)
    camera.lookAt(curTgt.current)
  })

  return null
}

function ViewerActorNode({
  id,
  index,
  basePos,
  label,
  color,
  kind,
  action,
  isFocused,
  isNearFocused,
  totalNodes,
  reducedMotion,
  openingPlan,
  assemblyStateRef,
  onSelect,
}: {
  id: string
  index: number
  basePos: [number, number, number]
  label: string
  color: string
  kind: ActorKind
  action: ChapterAction
  isFocused: boolean
  isNearFocused: boolean
  totalNodes: number
  reducedMotion: boolean
  openingPlan: OpeningPlan
  assemblyStateRef: React.MutableRefObject<{ elapsed: number; skipped: boolean }>
  onSelect: () => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const cageRef = useRef<THREE.Group>(null)
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const actionRef = useRef<ActionTransformState>({
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    scaleMul: 1,
    emissiveMul: 0.7,
  })

  useFrame((state, rawDelta) => {
    if (!groupRef.current) return
    const delta = clampFrameDelta(rawDelta)

    if (reducedMotion) {
      computeActionTransform(action, 0, isFocused, true, actionRef.current)
      groupRef.current.position.set(
        basePos[0] + actionRef.current.offsetX,
        basePos[1] + actionRef.current.offsetY,
        basePos[2] + actionRef.current.offsetZ
      )
      groupRef.current.rotation.set(
        actionRef.current.rotX,
        actionRef.current.rotY,
        actionRef.current.rotZ
      )
      groupRef.current.scale.setScalar(actionRef.current.scaleMul)
      if (coreMatRef.current) {
        coreMatRef.current.emissiveIntensity = isFocused ? 1.45 : 0.2
      }
      return
    }

    const elapsed = state.clock.getElapsedTime()
    const reveal = getActorReveal(
      assemblyStateRef.current.elapsed,
      index,
      openingPlan,
      reducedMotion,
      assemblyStateRef.current.skipped
    )

    computeActionTransform(action, elapsed + index * 0.45, isFocused, false, actionRef.current)
    const a = actionRef.current

    groupRef.current.position.set(
      basePos[0] + a.offsetX,
      basePos[1] + reveal.yOffset + a.offsetY,
      basePos[2] + a.offsetZ
    )
    groupRef.current.rotation.set(a.rotX, a.rotY, a.rotZ)
    groupRef.current.scale.setScalar(reveal.scale * a.scaleMul)

    if (cageRef.current) {
      cageRef.current.rotation.y += delta * (isFocused ? 0.5 : 0.15)
    }
    if (coreMatRef.current) {
      coreMatRef.current.emissiveIntensity = isFocused ? a.emissiveMul : 0.2 * a.emissiveMul
    }
  })

  return (
    <group ref={groupRef} key={id} position={basePos} onClick={onSelect}>
      <ActorSculpture
        kind={kind}
        color={color}
        emissiveIntensity={isFocused ? 1.4 : 0.2}
        wireframeOpacity={isFocused ? 0.92 : 0.25}
        coreMatRef={coreMatRef}
        cageRef={cageRef}
      />

      {isFocused && (
        <mesh rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.7, 0.03, 8, 24]} />
          <meshBasicMaterial color="#C9D6E3" transparent opacity={0.6} />
        </mesh>
      )}

      <Html position={[0, 0.92, 0]} center distanceFactor={12}>
        <div
          className={`pointer-events-none px-2 py-0.5 rounded border whitespace-nowrap transition-all duration-300 ${
            isFocused
              ? 'bg-blueprint-ink/90 border-signal-cyan text-signal-cyan shadow-[0_0_15px_rgba(76,184,196,0.5)] opacity-100'
              : isNearFocused || totalNodes <= 7
              ? 'bg-blueprint-ink/60 border-chalk-line/15 text-chalk-line/60 opacity-75'
              : 'opacity-0 scale-95 border-transparent'
          }`}
        >
          <div className="font-mono text-[8px] uppercase tracking-widest text-brass font-bold">
            {String(index + 1).padStart(2, '0')}
          </div>
          <div className="font-display text-[10px] font-semibold text-chalk-line truncate max-w-[125px]">
            {label}
          </div>
        </div>
      </Html>
    </group>
  )
}

function ViewerRevealedLink({
  index,
  origin,
  openingPlan,
  assemblyStateRef,
  reducedMotion,
  children,
}: {
  index: number
  origin: [number, number, number]
  openingPlan: OpeningPlan
  assemblyStateRef: React.MutableRefObject<{ elapsed: number; skipped: boolean }>
  reducedMotion: boolean
  children: React.ReactNode
}) {
  const outerRef = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!outerRef.current) return
    const reveal = getLinkReveal(
      assemblyStateRef.current.elapsed,
      index,
      openingPlan,
      reducedMotion,
      assemblyStateRef.current.skipped
    )
    outerRef.current.visible = reveal.visible
    const s = Math.max(0.001, reveal.progress)
    outerRef.current.scale.setScalar(s)
  })

  return (
    <group position={origin}>
      <group ref={outerRef}>
        <group position={[-origin[0], -origin[1], -origin[2]]}>{children}</group>
      </group>
    </group>
  )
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
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768
  const tierConfig = useMemo(
    () => TIER_CONFIGS[detectPerformanceTier({ isMobile, reducedMotion })],
    [isMobile, reducedMotion]
  )
  const hasWebGL =
    typeof window !== 'undefined' &&
    typeof WebGLRenderingContext !== 'undefined' &&
    Boolean(window.navigator) &&
    !/jsdom/i.test(window.navigator.userAgent || '')

  // 1. Prioritize first-class graph nodes & edges; fall back to stages only for legacy scenes
  const { gNodes, gEdges, gStages, nodeActionById } = useMemo(() => {
    const actionMap = new Map<string, ChapterAction>()
    if (nodes && nodes.length > 0) {
      const firstClassNodes: GraphNodeInput[] = nodes.map((n) => {
        const kind = (n.meta?.kind as string | undefined) || n.node_type
        if (n.meta?.action) {
          actionMap.set(n.id, resolveChapterAction(String(n.meta.action)))
        }
        return {
          id: n.id,
          label: n.label,
          type: kind,
        }
      })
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
      return { gNodes: firstClassNodes, gEdges: firstClassEdges, gStages: firstClassStages, nodeActionById: actionMap }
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

    return { gNodes: rawNodes, gEdges: rawEdges, gStages: rawStages, nodeActionById: actionMap }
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

  // Active keyframe camera coordinates & active stage action
  const activeKeyframe = keyframes[Math.min(activeIdx, keyframes.length - 1)] || keyframes[0]
  const activeStageObj = stages[Math.min(activeIdx, stages.length - 1)]
  const activeStageAction = resolveChapterAction(
    activeStageObj && 'camera_keyframe' in activeStageObj && activeStageObj.camera_keyframe && typeof activeStageObj.camera_keyframe === 'object'
      ? (activeStageObj.camera_keyframe as Record<string, unknown>).action as string | undefined
      : undefined,
    activeIdx,
    activeStageObj?.title
  )
  const targetCamPos = activeKeyframe?.pos || new THREE.Vector3(0, 4, 12)
  const targetCamLook = activeKeyframe?.tgt || new THREE.Vector3(0, 0, 0)

  const openingPlan = useMemo(
    () => computeOpeningPlan(layout.nodes.length, layout.edges.length),
    [layout.nodes.length, layout.edges.length]
  )
  const assemblyStateRef = useRef<{ elapsed: number; skipped: boolean }>({
    elapsed: 0,
    skipped: reducedMotion,
  })

  useEffect(() => {
    if (reducedMotion) {
      assemblyStateRef.current.skipped = true
      return
    }
    const skip = () => {
      assemblyStateRef.current.skipped = true
    }
    window.addEventListener('pointerdown', skip, { passive: true, once: true })
    window.addEventListener('keydown', skip, { passive: true, once: true })
    window.addEventListener('wheel', skip, { passive: true, once: true })
    return () => {
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', skip)
    }
  }, [reducedMotion])

  return (
    <Canvas
      frameloop={reducedMotion ? 'demand' : 'always'}
      dpr={tierConfig.dpr}
      camera={{ position: [0, 4, 12], fov: 48 }}
      gl={{ alpha: true, antialias: tierConfig.antialias, powerPreference: 'high-performance' }}
    >
      <ambientLight intensity={0.65} />
      <directionalLight position={[10, 15, 10]} intensity={1.1} />
      <pointLight position={[0, 10, 5]} intensity={1.5} color="#4CB8C4" />

      {/* Grid Floor */}
      <gridHelper args={[40, 40, '#4CB8C4', '#1A334E']} position={[0, -2, 0]} />

      {/* Smooth Dynamic Catmull-Rom Camera Orbiting Active Stage */}
      <StageCameraController
        keyframes={keyframes}
        activeIdx={activeIdx}
        targetPos={targetCamPos}
        targetLookAt={targetCamLook}
        reducedMotion={reducedMotion}
        openingPlan={openingPlan}
        assemblyStateRef={assemblyStateRef}
      />

      {/* Iconic Positioned 3D Story Sculptures */}
      {layout.nodes.map((node, i) => {
        const focusedSet = activeKeyframe?.focusNodeIds
        const isFocused = focusedSet && focusedSet.size > 0 ? focusedSet.has(node.id) : i === activeIdx
        const kind = resolveActorKind(node.type, node.label)
        const action = isFocused
          ? activeStageAction
          : nodeActionById.get(node.id) || resolveChapterAction(undefined, i, node.label)

        return (
          <ViewerActorNode
            key={node.id}
            id={node.id}
            index={i}
            basePos={node.pos}
            label={node.label}
            color={node.color}
            kind={kind}
            action={action}
            isFocused={isFocused}
            isNearFocused={Math.abs(i - activeIdx) <= 1}
            totalNodes={layout.nodes.length}
            reducedMotion={reducedMotion}
            openingPlan={openingPlan}
            assemblyStateRef={assemblyStateRef}
            onSelect={() => onSelectStage?.(i)}
          />
        )
      })}

      {/* Positioned Protocol Conduits, Packets & Async Queue Rings */}
      {layout.edges.map((edge, edgeIdx) => {
        const mid: [number, number, number] = [
          (edge.p1[0] + edge.p2[0]) / 2,
          (edge.p1[1] + edge.p2[1]) / 2 + 0.08,
          (edge.p1[2] + edge.p2[2]) / 2,
        ]

        return (
          <ViewerRevealedLink
            key={edge.id}
            index={edgeIdx}
            origin={edge.p1}
            openingPlan={openingPlan}
            assemblyStateRef={assemblyStateRef}
            reducedMotion={reducedMotion}
          >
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
          </ViewerRevealedLink>
        )
      })}

      {/* Selective Bloom gated to high tier */}
      {hasWebGL && tierConfig.bloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.55} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
