/**
 * CanvasViewport.tsx — Interactive 3D CAD Architecture Viewport
 * ─────────────────────────────────────────────────────────────
 * R3F Viewport with deterministic auto-framing, dynamic grid floor with scan ring,
 * protocol-colored Quadratic Bezier conduits with animated packet streams,
 * LOD labels, view controls cluster, orthographic minimap, and CAD empty state.
 */

import React, { useMemo, useRef, useEffect, useState, useCallback } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, OrbitControls, Html, ContactShadows, Environment } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import type { TemplateType } from '../../lib/types'
import type { InferredConnection } from '../../lib/builderAutomation'
import {
  computeSugiyamaLayout3D,
  getProtocolColor,
  getPacketSpeedFromLatency,
  isAsyncQueueProtocol,
} from '../../lib/graphLayout3D'
import useReducedMotion from '../../hooks/useReducedMotion'
import type { ChaosState } from '../ChaosControlDeck'
import { detectPerformanceTier, TIER_CONFIGS } from '../../three/performanceTier'
import {
  resolveActorKind,
  resolveChapterAction,
  computeActionTransform,
  type ActorKind,
  type ChapterAction,
  type ActionTransformState,
} from '../../lib/storyMotion'
import { computeFailureSequence } from '../../lib/openingAssembly'
import { ActorSculpture } from '../three/ActorMesh'
import {
  FailureBurstAndRipples,
  AmbientDustParticles,
  ActorGroundRing,
  ConduitWalkersInstanced,
  type AffectedConduit,
} from './StudioSceneFX'
import {
  computeCameraFit,
  computeEntranceDelay,
  computeFloatOffset,
  computePacketPhases,
  computeConduitControlPoint,
  computeTrafficGridFrequency,
} from './studio3DUtils'
import ViewControls from './ViewControls'
import Minimap from './Minimap'

export const MOTION = {
  entrance: {
    staggerMs: 70,
    durationMs: 420,
    labelDelayMs: 120,
    startScale: 0.001,
    startYOffset: -0.6,
  },
  idle: {
    floatAmplitude: 0.05,
    floatPeriod: 4.2,
    phaseMultiplier: 0.7,
    cageRotationIdle: 0.12,
    cageRotationActive: 0.5,
    cageAxisMultipliers: [1.0, 1.3, 0.8] as const,
  },
  active: {
    emissiveMin: 0.6,
    emissiveMax: 1.15,
    emissiveFreq: 0.55,
    ringScaleStart: 1.0,
    ringScaleEnd: 2.2,
    ringOpacityStart: 0.8,
    ringDuration: 1.6,
    ringColor: '#4CB8C4',
  },
  failure: {
    jitterMax: 0.035,
    jitterMin: 0.012,
    jitterFreq: 6,
    jitterDecayTime: 1.2,
    flickerMin: 0.4,
    flickerMax: 1.6,
    flickerFreq: 12,
    packetFadeDuration: 0.3,
  },
  radar: {
    ringStartY: 1.2,
    ringEndY: -0.2,
    duration: 1.8,
  },
  conduit: {
    liftDefault: 0.25,
    liftAsync: 0.45,
    drawDurationMs: 600,
    drawStaggerMs: 40,
  },
  packets: {
    defaultCount: 3,
    highTrafficCount: 5,
    reducedCount: 1,
    tail1Offset: 0.012,
    tail2Offset: 0.024,
    tail1Opacity: 0.5,
    tail2Opacity: 0.25,
  },
  glow: {
    nodeRadius: 0.55,
    nodeOpacity: 0.35,
    packetRadius: 0.2,
    packetOpacity: 0.4,
  },
  camera: {
    lerpFactor: 6,
    introDollyMultiplier: 1.35,
    introDurationMs: 900,
  },
  floor: {
    scanDuration: 3.5,
    scanMaxOpacity: 0.35,
    gridOpacityMin: 0.55,
    gridOpacityMax: 1.0,
    gridFreqMin: 0.2,
    gridFreqMax: 1.2,
  },
  hover: {
    scale: 1.08,
    durationMs: 150,
    emissiveBoost: 1.5,
  },
}

// Hoisted reusable Three.js objects for zero allocations in useFrame
const tempVec3A = new THREE.Vector3()
const tempVec3B = new THREE.Vector3()
const tempColorA = new THREE.Color()
const tempObject3D = new THREE.Object3D()

interface CanvasStageInput {
  id?: string
  title: string
  description?: string
  color?: string
  node_id?: string
  focus_node_ids?: string[]
  camera_keyframe?: Record<string, unknown> | null
  action?: string
  kind?: string
}

interface CanvasNodeInput {
  id: string
  label: string
  node_type?: string
  meta?: Record<string, unknown>
}

interface CanvasViewportProps {
  stages: CanvasStageInput[]
  nodes?: CanvasNodeInput[]
  activeIdx: number
  onSelectStage: (idx: number) => void
  selectedTemplate: TemplateType
  chaosState: ChaosState
  highlightedNodeIds?: string[]
  connections?: InferredConnection[]
  onOpenGenerate: () => void
  onAddStage: () => void
  className?: string
}

function StageNodeMesh({
  pos,
  stageIndex,
  stageId,
  stageCount,
  title,
  description,
  kind,
  action,
  isActive,
  isNearActive,
  isFailed,
  isDownstreamFailed,
  isHighlighted,
  color,
  onClick,
  reducedMotion,
}: {
  pos: [number, number, number]
  stageIndex: number
  stageId: string
  stageCount: number
  title: string
  description?: string
  kind: ActorKind
  action: ChapterAction
  isActive: boolean
  isNearActive: boolean
  isFailed: boolean
  isDownstreamFailed?: boolean
  isHighlighted?: boolean
  color: string
  onClick: () => void
  reducedMotion: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)
  const cageRef = useRef<THREE.Mesh>(null)
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const activeRingRef = useRef<THREE.Mesh>(null)
  const activeRingMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const radarRingRef = useRef<THREE.Mesh>(null)
  const radarRingMatRef = useRef<THREE.MeshBasicMaterial>(null)

  const [isHovered, setIsHovered] = useState(false)
  const hoverScaleRef = useRef(1.0)
  const actionStateRef = useRef<ActionTransformState>({
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    scaleMul: 1,
    emissiveMul: 0.7,
  })

  // Track per-node entrance animation time keyed on stageId
  const nodeAnimRef = useRef<{ id: string; startTime: number; failStartTime: number | null }>({
    id: stageId,
    startTime: typeof performance !== 'undefined' ? performance.now() : 0,
    failStartTime: null,
  })

  if (nodeAnimRef.current.id !== stageId) {
    nodeAnimRef.current = {
      id: stageId,
      startTime: typeof performance !== 'undefined' ? performance.now() : 0,
      failStartTime: null,
    }
  }

  useEffect(() => {
    if (isFailed && nodeAnimRef.current.failStartTime === null) {
      nodeAnimRef.current.failStartTime = typeof performance !== 'undefined' ? performance.now() : 0
    } else if (!isFailed) {
      nodeAnimRef.current.failStartTime = null
    }
  }, [isFailed])

  // Cleanup cursor on unmount or unhover
  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined' && isHovered) {
        document.body.style.cursor = ''
      }
    }
  }, [isHovered])

  // HTML label fades in 120ms after its node starts
  const [labelVisible, setLabelVisible] = useState(reducedMotion)
  useEffect(() => {
    if (reducedMotion) {
      setLabelVisible(true)
      return
    }
    const delay = computeEntranceDelay(stageIndex, MOTION.entrance.staggerMs) + MOTION.entrance.labelDelayMs
    const timer = setTimeout(() => {
      setLabelVisible(true)
    }, delay)
    return () => clearTimeout(timer)
  }, [reducedMotion, stageIndex, stageId, stageCount])

  useFrame((state, delta) => {
    if (!groupRef.current) return

    const effectiveAction: ChapterAction = isFailed ? 'fails' : action

    if (reducedMotion) {
      computeActionTransform(effectiveAction, 0, isActive, true, actionStateRef.current)
      groupRef.current.position.set(
        pos[0] + actionStateRef.current.offsetX,
        pos[1] + actionStateRef.current.offsetY,
        pos[2] + actionStateRef.current.offsetZ
      )
      groupRef.current.rotation.set(
        actionStateRef.current.rotX,
        actionStateRef.current.rotY,
        actionStateRef.current.rotZ
      )
      groupRef.current.scale.setScalar(actionStateRef.current.scaleMul)
      if (coreMatRef.current) {
        coreMatRef.current.emissiveIntensity = isHighlighted ? 1.6 : isActive ? 0.95 : 0.28
      }
      return
    }

    const now = performance.now()
    const elapsedSeconds = state.clock.getElapsedTime()

    // 1. Entrance stagger
    const entranceDelay = computeEntranceDelay(stageIndex, MOTION.entrance.staggerMs)
    const elapsedEntrance = Math.max(0, now - nodeAnimRef.current.startTime - entranceDelay)
    const entranceT = Math.min(1, elapsedEntrance / MOTION.entrance.durationMs)
    const easeOut = 1 - Math.pow(1 - entranceT, 3)
    const entranceScale = MOTION.entrance.startScale + (1 - MOTION.entrance.startScale) * easeOut
    const entranceYOffset = MOTION.entrance.startYOffset * (1 - easeOut)

    // 2. Idle life & Action procedural choreography (9 distinct actions)
    const floatOffsetY = computeFloatOffset(stageIndex, elapsedSeconds, MOTION.idle.floatAmplitude, MOTION.idle.floatPeriod)
    computeActionTransform(effectiveAction, elapsedSeconds + stageIndex * 0.4, isActive, false, actionStateRef.current)
    const act = actionStateRef.current

    // 3. Failure jitter + crack scale pulse & emissive spike (Phase B2)
    let jitterX = 0
    let jitterZ = 0
    let failScaleMul = 1
    let failEmissiveBoost = 0
    let recovered = false
    if (isFailed) {
      const failElapsed = nodeAnimRef.current.failStartTime ? (now - nodeAnimRef.current.failStartTime) / 1000 : 0
      const seq = computeFailureSequence(failElapsed, reducedMotion)
      recovered = seq.recovered
      if (!recovered) {
        const decay = Math.max(0, 1 - failElapsed / MOTION.failure.jitterDecayTime)
        const amp = MOTION.failure.jitterMin + decay * (MOTION.failure.jitterMax - MOTION.failure.jitterMin)
        jitterX = Math.sin(elapsedSeconds * MOTION.failure.jitterFreq * Math.PI * 2) * amp
        jitterZ = Math.cos(elapsedSeconds * MOTION.failure.jitterFreq * Math.PI * 2 * 1.3) * amp
        failScaleMul = seq.crackScaleMul
        failEmissiveBoost = seq.crackEmissiveBoost
      }
    }

    // 4. Hover scale lerp
    const targetHover = isHovered ? MOTION.hover.scale : 1.0
    const hoverLerpSpeed = delta / (MOTION.hover.durationMs / 1000)
    hoverScaleRef.current += (targetHover - hoverScaleRef.current) * Math.min(1, hoverLerpSpeed * 6)

    const finalScale = entranceScale * hoverScaleRef.current * act.scaleMul * failScaleMul
    groupRef.current.position.set(
      pos[0] + jitterX + act.offsetX,
      pos[1] + entranceYOffset + floatOffsetY + act.offsetY,
      pos[2] + jitterZ + act.offsetZ
    )
    groupRef.current.rotation.set(act.rotX, act.rotY, act.rotZ)
    groupRef.current.scale.set(finalScale, finalScale, finalScale)

    // 5. Orbital cage rotation
    if (cageRef.current) {
      const rotSpeed = delta * (isActive || isHighlighted ? MOTION.idle.cageRotationActive : MOTION.idle.cageRotationIdle)
      cageRef.current.rotation.x += rotSpeed * MOTION.idle.cageAxisMultipliers[0]
      cageRef.current.rotation.y += rotSpeed * MOTION.idle.cageAxisMultipliers[1]
      cageRef.current.rotation.z += rotSpeed * MOTION.idle.cageAxisMultipliers[2]
    }

    // 6. Core emissive breathing / flicker / boost
    if (coreMatRef.current) {
      if (isFailed && !recovered) {
        const flick = 1.0 + 0.6 * Math.sin(elapsedSeconds * MOTION.failure.flickerFreq * Math.PI * 2) * Math.cos(elapsedSeconds * 7.5)
        coreMatRef.current.emissiveIntensity = Math.min(MOTION.failure.flickerMax, Math.max(MOTION.failure.flickerMin, flick)) + failEmissiveBoost
      } else if (isActive) {
        coreMatRef.current.emissiveIntensity = act.emissiveMul * (isHovered ? MOTION.hover.emissiveBoost : 1.0)
      } else if (isHighlighted) {
        coreMatRef.current.emissiveIntensity = 1.6 * (isHovered ? MOTION.hover.emissiveBoost : 1.0)
      } else {
        coreMatRef.current.emissiveIntensity = 0.28 * act.emissiveMul * (isHovered ? MOTION.hover.emissiveBoost : 1.0)
      }
    }

    // 7. Active expanding torus ring
    if (activeRingRef.current && activeRingMatRef.current && isActive && !isFailed) {
      const ringT = (elapsedSeconds % MOTION.active.ringDuration) / MOTION.active.ringDuration
      const ringScale = MOTION.active.ringScaleStart + (MOTION.active.ringScaleEnd - MOTION.active.ringScaleStart) * ringT
      activeRingRef.current.scale.set(ringScale, ringScale, 1)
      activeRingMatRef.current.opacity = MOTION.active.ringOpacityStart * (1 - ringT)
    }

    // 8. Radar finding sweep ring
    if (radarRingRef.current && radarRingMatRef.current && isHighlighted) {
      const radarT = (elapsedSeconds % MOTION.radar.duration) / MOTION.radar.duration
      const ringY = MOTION.radar.ringStartY + (MOTION.radar.ringEndY - MOTION.radar.ringStartY) * radarT
      radarRingRef.current.position.set(0, ringY, 0)
      radarRingMatRef.current.opacity = Math.sin(radarT * Math.PI) * 0.85
    }
  })

  const nodeColor =
    isFailed || isHighlighted
      ? '#D9415D'
      : isDownstreamFailed
      ? '#64748B'
      : isActive
      ? '#4CB8C4'
      : color || '#C9D6E3'

  return (
    <group
      ref={groupRef}
      position={pos}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setIsHovered(true)
        if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        setIsHovered(false)
        if (typeof document !== 'undefined') document.body.style.cursor = ''
      }}
    >
      {/* Iconic Low-Poly 3D Sculpture keyed by actor kind */}
      <ActorSculpture
        kind={kind}
        color={nodeColor}
        emissiveIntensity={isHighlighted ? 1.5 : isActive ? 0.95 : 0.28}
        wireframeOpacity={isActive || isHighlighted ? 0.92 : 0.42}
        coreMatRef={coreMatRef}
        cageRef={cageRef as unknown as React.Ref<THREE.Group>}
      />

      {/* Core Glow Halo (Additive Sprite/Plane) */}
      <mesh>
        <planeGeometry args={[1.1, 1.1]} />
        <meshBasicMaterial
          color={nodeColor}
          transparent
          opacity={isActive || isHighlighted ? MOTION.glow.nodeOpacity : 0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Active Expanding Torus Ring */}
      {isActive && !isFailed && !reducedMotion && (
        <mesh ref={activeRingRef} position={[0, -0.36, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55, 0.025, 16, 32]} />
          <meshBasicMaterial
            ref={activeRingMatRef}
            color={MOTION.active.ringColor}
            transparent
            opacity={0.8}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Radar Finding Sweep Ring */}
      {isHighlighted && !reducedMotion && (
        <mesh ref={radarRingRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.62, 0.70, 32]} />
          <meshBasicMaterial
            ref={radarRingMatRef}
            color="#D9415D"
            transparent
            opacity={0.8}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Floating 3D HTML Billboard Label (kept mounted to avoid portal unmount races, dimmed when crowded) */}
      <Html position={[0, 0.92, 0]} center distanceFactor={11} zIndexRange={[80, 0]}>
        <div
          onClick={(e) => {
            e.stopPropagation()
            onClick()
          }}
          title={description ? `${title} — ${description}` : title}
          className={`cursor-pointer px-2 py-1 rounded-sm border whitespace-nowrap select-none group transition-opacity duration-300 ${
            labelVisible && (isActive || isNearActive || isHighlighted || stageCount <= 6)
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          } ${
            isHighlighted
              ? 'bg-red-950/95 border-red-500 text-red-300 shadow-[0_0_20px_rgba(217,65,93,0.8)]'
              : isActive
              ? 'bg-[#081726]/95 border-signal-cyan text-signal-cyan shadow-[0_0_15px_rgba(76,184,196,0.5)] ring-1 ring-signal-cyan/40'
              : 'bg-[#081524]/85 border-chalk-line/20 text-chalk-line/80 hover:border-chalk-line/40 hover:text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className="font-mono text-[9px] uppercase tracking-widest text-brass font-bold">
              {String(stageIndex + 1).padStart(2, '0')}
            </span>
            {isActive && <span className="w-1.5 h-1.5 rounded-full bg-signal-cyan animate-pulse" />}
          </div>
          <div className="font-display text-[11px] font-semibold text-chalk-line truncate max-w-[140px] leading-tight">
            {title || `Stage ${stageIndex + 1}`}
          </div>
          {isHighlighted && (
            <div className="font-mono text-[8px] uppercase tracking-wider text-red-400 font-bold mt-0.5">
              Needs attention
            </div>
          )}
          {isFailed && (
            <div className="font-mono text-[8px] uppercase tracking-wider text-oxide-red font-bold mt-0.5">
              Hiccup test
            </div>
          )}
        </div>
      </Html>
    </group>
  )
}

/**
 * Curved Conduit Line with draw-on animation over 600ms staggered 40ms.
 */
function CurvedConduit({
  p1,
  p2,
  protocolColor,
  isHighTraffic,
  lift,
  index,
  reducedMotion,
}: {
  p1: [number, number, number]
  p2: [number, number, number]
  protocolColor: string
  isHighTraffic: boolean
  lift: number
  index: number
  reducedMotion: boolean
}) {
  const cp = useMemo(() => computeConduitControlPoint(p1, p2, lift), [p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], lift])

  const curve = useMemo(() => {
    return new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(p1[0], p1[1], p1[2]),
      new THREE.Vector3(cp[0], cp[1], cp[2]),
      new THREE.Vector3(p2[0], p2[1], p2[2])
    )
  }, [p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], lift])

  const fullPoints = useMemo(() => curve.getPoints(24), [curve])

  const [pointCount, setPointCount] = useState(reducedMotion ? 25 : 2)

  useEffect(() => {
    if (reducedMotion) {
      setPointCount(25)
      return
    }
    const startTime = (typeof performance !== 'undefined' ? performance.now() : 0) + index * MOTION.conduit.drawStaggerMs
    const interval = setInterval(() => {
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : 0) - startTime
      if (elapsed <= 0) return
      const t = Math.min(1, elapsed / MOTION.conduit.drawDurationMs)
      const count = Math.max(2, Math.floor(t * 24) + 1)
      setPointCount(count)
      if (t >= 1) clearInterval(interval)
    }, 25)
    return () => clearInterval(interval)
  }, [reducedMotion, index])

  const pointsToRender = useMemo(() => fullPoints.slice(0, pointCount), [fullPoints, pointCount])

  return (
    <Line
      points={pointsToRender}
      color={protocolColor}
      lineWidth={isHighTraffic ? 2.5 : 1.5}
      transparent
      opacity={0.8}
    />
  )
}

/**
 * Unified packet streams across all conduits rendered via a single InstancedMesh.
 * Features 2-sphere comet trails, packet head glow halo, and failure fade-out.
 */
function PacketStreamsInstanced({
  connections,
  positions,
  chaosState,
  activeIdx,
  reducedMotion,
}: {
  connections: { fromIdx: number; toIdx: number; protocol?: string; latencyMs?: number }[]
  positions: [number, number, number][]
  chaosState: ChaosState
  activeIdx: number
  reducedMotion: boolean
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)

  const packetsPerEdge = reducedMotion
    ? MOTION.packets.reducedCount
    : chaosState.trafficRps > 5000
    ? MOTION.packets.highTrafficCount
    : MOTION.packets.defaultCount

  // Each packet has 1 head, 2 tails, 1 halo = 4 instances
  const totalInstances = connections.length * packetsPerEdge * 4
  const maxInstances = Math.max(1, connections.length * 5 * 4)

  // Memoize quadratic bezier curves for all active connections
  const conduitCurves = useMemo(() => {
    return connections.map((conn) => {
      const p1 = positions[conn.fromIdx] || [0, 0, 0]
      const p2 = positions[conn.toIdx] || [0, 0, 0]
      const isAsync = isAsyncQueueProtocol(conn.protocol)
      const lift = isAsync ? MOTION.conduit.liftAsync : MOTION.conduit.liftDefault
      const cp = computeConduitControlPoint(p1, p2, lift)
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(p1[0], p1[1], p1[2]),
        new THREE.Vector3(cp[0], cp[1], cp[2]),
        new THREE.Vector3(p2[0], p2[1], p2[2])
      )
      const speed = getPacketSpeedFromLatency(conn.latencyMs, conn.protocol)
      const color = conn.protocol ? getProtocolColor(conn.protocol) : chaosState.trafficRps > 5000 ? '#D97706' : '#4CB8C4'
      return { curve, speed, color, fromIdx: conn.fromIdx, toIdx: conn.toIdx }
    })
  }, [connections, positions, chaosState.trafficRps])

  // Track fade elapsed time for connections connected to failed node
  const fadeMapRef = useRef<{ [key: number]: number }>({})

  useFrame((state, delta) => {
    if (!meshRef.current) return

    const elapsed = state.clock.getElapsedTime()
    const phases = computePacketPhases(packetsPerEdge)
    let instanceIdx = 0

    for (let cIdx = 0; cIdx < conduitCurves.length; cIdx++) {
      const { curve, speed, color, fromIdx, toIdx } = conduitCurves[cIdx]
      const isFailedEdge = chaosState.nodeFailed && (fromIdx === activeIdx || toIdx === activeIdx)

      if (isFailedEdge) {
        fadeMapRef.current[cIdx] = Math.min(1, (fadeMapRef.current[cIdx] || 0) + delta / MOTION.failure.packetFadeDuration)
      } else {
        fadeMapRef.current[cIdx] = 0
      }

      const fadeFactor = isFailedEdge ? Math.max(0, 1 - (fadeMapRef.current[cIdx] || 0)) : 1.0

      for (let pIdx = 0; pIdx < packetsPerEdge; pIdx++) {
        const basePhase = phases[pIdx] || 0
        const tHead = reducedMotion
          ? basePhase
          : (basePhase + elapsed * speed * (isFailedEdge ? 0 : 0.35)) % 1.0
        const tTail1 = (tHead - MOTION.packets.tail1Offset + 1.0) % 1.0
        const tTail2 = (tHead - MOTION.packets.tail2Offset + 1.0) % 1.0

        // 1. Packet Head (radius ~0.11)
        curve.getPoint(tHead, tempVec3A)
        tempObject3D.position.copy(tempVec3A)
        tempObject3D.scale.setScalar(fadeFactor * 1.0)
        tempObject3D.updateMatrix()
        meshRef.current.setMatrixAt(instanceIdx, tempObject3D.matrix)
        tempColorA.set(color)
        meshRef.current.setColorAt(instanceIdx, tempColorA)
        instanceIdx++

        // 2. Tail Sphere 1 (scale 0.75, opacity 0.5)
        curve.getPoint(tTail1, tempVec3B)
        tempObject3D.position.copy(tempVec3B)
        tempObject3D.scale.setScalar(fadeFactor * 0.75)
        tempObject3D.updateMatrix()
        meshRef.current.setMatrixAt(instanceIdx, tempObject3D.matrix)
        tempColorA.set(color).multiplyScalar(MOTION.packets.tail1Opacity)
        meshRef.current.setColorAt(instanceIdx, tempColorA)
        instanceIdx++

        // 3. Tail Sphere 2 (scale 0.55, opacity 0.25)
        curve.getPoint(tTail2, tempVec3B)
        tempObject3D.position.copy(tempVec3B)
        tempObject3D.scale.setScalar(fadeFactor * 0.55)
        tempObject3D.updateMatrix()
        meshRef.current.setMatrixAt(instanceIdx, tempObject3D.matrix)
        tempColorA.set(color).multiplyScalar(MOTION.packets.tail2Opacity)
        meshRef.current.setColorAt(instanceIdx, tempColorA)
        instanceIdx++

        // 4. Head Halo (scale 1.8, additive glow)
        tempObject3D.position.copy(tempVec3A)
        tempObject3D.scale.setScalar(fadeFactor * 1.8)
        tempObject3D.updateMatrix()
        meshRef.current.setMatrixAt(instanceIdx, tempObject3D.matrix)
        tempColorA.set(color).multiplyScalar(MOTION.glow.packetOpacity)
        meshRef.current.setColorAt(instanceIdx, tempColorA)
        instanceIdx++
      }
    }

    // Hide any unused instance slots
    while (instanceIdx < maxInstances) {
      tempObject3D.position.set(0, -999, 0)
      tempObject3D.scale.set(0, 0, 0)
      tempObject3D.updateMatrix()
      meshRef.current.setMatrixAt(instanceIdx, tempObject3D.matrix)
      instanceIdx++
    }

    meshRef.current.instanceMatrix.needsUpdate = true
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true
    }
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, maxInstances]}
      count={totalInstances}
    >
      <sphereGeometry args={[0.11, 8, 8]} />
      <meshBasicMaterial transparent blending={THREE.AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  )
}

/**
 * Dynamic Grid Floor with breathing opacity and circular scan sweep ring
 */
function DynamicFloor({
  gridSize,
  gridY,
  center,
  trafficRps,
  reducedMotion,
}: {
  gridSize: number
  gridY: number
  center: [number, number, number]
  trafficRps: number
  reducedMotion: boolean
}) {
  const gridHelperRef = useRef<THREE.GridHelper>(null)
  const scanRingRef = useRef<THREE.Mesh>(null)
  const scanRingMatRef = useRef<THREE.MeshBasicMaterial>(null)

  useFrame((state) => {
    if (reducedMotion) return

    const elapsed = state.clock.getElapsedTime()

    // 1. Floor grid breathing opacity scaled by chaos traffic RPS
    if (gridHelperRef.current) {
      const freq = computeTrafficGridFrequency(trafficRps, MOTION.floor.gridFreqMin, MOTION.floor.gridFreqMax)
      const opacity = MOTION.floor.gridOpacityMin + (MOTION.floor.gridOpacityMax - MOTION.floor.gridOpacityMin) * (0.5 + 0.5 * Math.sin(elapsed * freq * Math.PI * 2))
      const mat = gridHelperRef.current.material as THREE.Material | THREE.Material[]
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          m.transparent = true
          m.opacity = opacity
        })
      } else if (mat) {
        mat.transparent = true
        mat.opacity = opacity
      }
    }

    // 2. Expanding thin scan sweep ring
    if (scanRingRef.current && scanRingMatRef.current) {
      const t = (elapsed % MOTION.floor.scanDuration) / MOTION.floor.scanDuration
      const maxRadius = gridSize * 0.5
      const currentRadius = Math.max(0.01, t * maxRadius)
      scanRingRef.current.scale.set(currentRadius, currentRadius, 1)
      scanRingMatRef.current.opacity = MOTION.floor.scanMaxOpacity * (1 - t)
    }
  })

  return (
    <group position={[center[0], gridY, center[2]]}>
      <gridHelper
        ref={gridHelperRef}
        args={[gridSize, gridSize, '#4CB8C4', '#152A3E']}
        position={[0, 0, 0]}
      />

      {/* Expanding Floor Scan Ring (Additive) */}
      {!reducedMotion && (
        <mesh ref={scanRingRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.96, 1.0, 64]} />
          <meshBasicMaterial
            ref={scanRingMatRef}
            color="#4CB8C4"
            transparent
            opacity={0.35}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  )
}

/**
 * Controller inside R3F that responds to Fit, Reset, and Zoom actions
 * with damped lerp and jsdom-safe fallbacks.
 */
function CameraRig({
  fitResult,
  fitTrigger,
  zoomAction,
  resetTrigger,
  reducedMotion,
  stagePositions,
  activeIdx,
}: {
  fitResult: ReturnType<typeof computeCameraFit>
  fitTrigger: number
  zoomAction: { type: 'in' | 'out'; count: number }
  resetTrigger: number
  reducedMotion: boolean
  stagePositions: [number, number, number][]
  activeIdx: number
}) {
  let camera: any = null
  try {
    const three = useThree()
    camera = three?.camera
  } catch {
    // In mock testing environments where useThree is not provided
  }
  const controlsRef = useRef<OrbitControlsImpl>(null)

  const targetPosRef = useRef<[number, number, number]>([...fitResult.position])
  const targetLookRef = useRef<[number, number, number]>([...fitResult.center])
  const camAnimatingRef = useRef(true)
  const introActiveRef = useRef(!reducedMotion)
  const introStartRef = useRef(typeof performance !== 'undefined' ? performance.now() : 0)

  // Catmull-Rom cinematic camera rail built across all chapters/stages
  const splineCurve = useMemo(() => {
    if (!stagePositions || stagePositions.length < 2) return null
    const pts = stagePositions.map(
      (p, i) => new THREE.Vector3(p[0], p[1] + 2.8 + (i % 2) * 0.5, p[2] + 6.4)
    )
    return new THREE.CatmullRomCurve3(pts)
  }, [stagePositions])

  // On mount: start 1.35x further out for intro dolly if not reduced motion
  useEffect(() => {
    if (!camera) return
    if (reducedMotion || !camera.position?.lerp) {
      if (camera.position?.set) camera.position.set(...fitResult.position)
      if (camera.lookAt) camera.lookAt(...fitResult.center)
      return
    }
    const startPos: [number, number, number] = [
      fitResult.position[0] * MOTION.camera.introDollyMultiplier,
      fitResult.position[1] * MOTION.camera.introDollyMultiplier,
      fitResult.position[2] * MOTION.camera.introDollyMultiplier,
    ]
    camera.position.set(...startPos)
    camera.lookAt(...fitResult.center)
    targetPosRef.current = [...fitResult.position]
    introActiveRef.current = true
    introStartRef.current = typeof performance !== 'undefined' ? performance.now() : 0
  }, [])

  // Auto-fit when graph layout changes
  useEffect(() => {
    targetPosRef.current = [...fitResult.position]
    targetLookRef.current = [...fitResult.center]
    camAnimatingRef.current = true
    if (!camera) return
    if (controlsRef.current) {
      controlsRef.current.target.set(...fitResult.center)
      controlsRef.current.update()
    }
    if (reducedMotion || !camera.position?.lerp) {
      if (camera.position?.set) camera.position.set(...fitResult.position)
      if (camera.lookAt) camera.lookAt(...fitResult.center)
    }
  }, [fitTrigger, fitResult, camera, reducedMotion])

  // Follow active chapter smoothly along Catmull-Rom path when selected
  useEffect(() => {
    if (!splineCurve || activeIdx < 0 || activeIdx >= stagePositions.length) return
    const u = stagePositions.length > 1 ? activeIdx / (stagePositions.length - 1) : 0
    splineCurve.getPointAt(u, tempVec3A)
    const lookPt = stagePositions[activeIdx]
    targetPosRef.current = [tempVec3A.x, tempVec3A.y, tempVec3A.z]
    targetLookRef.current = [lookPt[0], lookPt[1], lookPt[2]]
    camAnimatingRef.current = true
    if (reducedMotion && camera?.position?.set) {
      camera.position.set(...targetPosRef.current)
      camera.lookAt?.(...targetLookRef.current)
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(...targetLookRef.current)
      controlsRef.current.update()
    }
  }, [activeIdx, splineCurve, stagePositions, camera, reducedMotion])

  // Reset Camera View
  useEffect(() => {
    if (!resetTrigger || !camera) return
    targetPosRef.current = [...fitResult.position]
    camAnimatingRef.current = true
    if (controlsRef.current) {
      controlsRef.current.target.set(...fitResult.center)
      controlsRef.current.update()
    }
    if (reducedMotion || !camera.position?.lerp) {
      if (camera.position?.set) camera.position.set(...fitResult.position)
      if (camera.lookAt) camera.lookAt(...fitResult.center)
    }
  }, [resetTrigger, fitResult, camera, reducedMotion])

  // Zoom In / Zoom Out actions
  useEffect(() => {
    if (!zoomAction.count || !camera) return
    const factor = zoomAction.type === 'in' ? 0.8 : 1.25
    targetPosRef.current = [
      targetPosRef.current[0] * factor,
      targetPosRef.current[1] * factor,
      targetPosRef.current[2] * factor,
    ]
    camAnimatingRef.current = true
    if (reducedMotion || !camera.position?.lerp) {
      if (camera.position?.set) camera.position.set(...targetPosRef.current)
    }
    if (controlsRef.current) {
      controlsRef.current.update()
    }
  }, [zoomAction, camera, reducedMotion])

  useFrame((_, delta) => {
    if (!camera || reducedMotion || !camera.position?.lerp || !camAnimatingRef.current) return

    const k = 1 - Math.exp(-MOTION.camera.lerpFactor * delta)
    tempVec3A.set(...targetPosRef.current)
    camera.position.lerp(tempVec3A, k)

    if (camera.position.distanceTo(tempVec3A) < 0.02) {
      camAnimatingRef.current = false
    }

    if (introActiveRef.current) {
      const now = typeof performance !== 'undefined' ? performance.now() : 0
      if (now - introStartRef.current > MOTION.camera.introDurationMs) {
        introActiveRef.current = false
      }
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      onStart={() => {
        camAnimatingRef.current = false
      }}
      enableDamping
      dampingFactor={0.06}
      maxPolarAngle={Math.PI / 2 + 0.05}
      minDistance={2.5}
      maxDistance={60}
    />
  )
}

const EMPTY_NODES: CanvasNodeInput[] = []
const EMPTY_HIGHLIGHTED: string[] = []
const EMPTY_CONNECTIONS: InferredConnection[] = []

export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  stages,
  nodes = EMPTY_NODES,
  activeIdx,
  onSelectStage,
  selectedTemplate,
  chaosState,
  highlightedNodeIds = EMPTY_HIGHLIGHTED,
  connections = EMPTY_CONNECTIONS,
  onOpenGenerate,
  onAddStage,
  className = '',
}) => {
  const reducedMotion = useReducedMotion()
  const [showGrid, setShowGrid] = useState(true)
  const [fitTrigger, setFitTrigger] = useState(0)
  const [resetTrigger, setResetTrigger] = useState(0)
  const [zoomAction, setZoomAction] = useState<{ type: 'in' | 'out'; count: number }>({ type: 'in', count: 0 })

  const stageCount = stages.length
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768
  const tierConfig = useMemo(() => {
    const tier = detectPerformanceTier({ isMobile, reducedMotion })
    return TIER_CONFIGS[tier]
  }, [isMobile, reducedMotion])

  const hasWebGL =
    typeof window !== 'undefined' &&
    typeof WebGLRenderingContext !== 'undefined' &&
    Boolean(window.navigator) &&
    !/jsdom/i.test(window.navigator.userAgent || '')

  const nodeById = useMemo(() => {
    const map = new Map<string, CanvasNodeInput>()
    for (const n of nodes) map.set(n.id, n)
    return map
  }, [nodes])

  // Sugiyama 3D Layout calculation when template is DAG or when explicit connections exist
  const sugiyamaPositions = useMemo(() => {
    if (selectedTemplate !== 'microservices_dag' && (!connections || connections.length === 0)) {
      return null
    }
    const gNodes =
      nodes && nodes.length > 0
        ? nodes.map((n, idx) => ({
            id: n.id,
            label: n.label || `Node ${idx + 1}`,
            type: n.node_type || 'service',
          }))
        : stages.map((s, idx) => ({
            id: s.id || `stage_${idx}`,
            label: s.title || `Stage ${idx + 1}`,
            type: idx === 0 ? 'client' : idx === stages.length - 1 ? 'database' : 'service',
          }))
    const gEdges = (connections && connections.length > 0 ? connections : []).map((c) => ({
      from: typeof c.from === 'string' ? c.from : (stages[c.from]?.id || `stage_${c.from}`),
      to: typeof c.to === 'string' ? c.to : (stages[c.to]?.id || `stage_${c.to}`),
      protocol: c.protocol || 'HTTPS',
    }))
    const res = computeSugiyamaLayout3D(gNodes, gEdges, {
      layerSpacing: 3.4,
      rankSpacing: 2.2,
      depthSpan: 2.0,
      primaryAxis: 'x',
    })
    return res.nodePositions
  }, [stages, nodes, connections, selectedTemplate])

  // 3D Node positions by parametric topology
  const positions = useMemo(() => {
    const count = Math.max(stageCount, 1)
    if (sugiyamaPositions) {
      return Array.from({ length: count }, (_, idx): [number, number, number] => {
        const id = nodes?.[idx]?.id ?? stages[idx]?.id ?? `stage_${idx}`
        return sugiyamaPositions.get(id) || [idx * 2.4 - ((count - 1) * 2.4) / 2, 0, 0]
      })
    }
    if (selectedTemplate === 'hub_spoke') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i === 0) return [0, 0, 0]
        const angle = ((i - 1) / Math.max(1, count - 1)) * Math.PI * 2
        const r = 3.2
        return [r * Math.cos(angle), 0, r * Math.sin(angle)]
      })
    }
    if (selectedTemplate === 'warehouse_grid') {
      const cols = Math.ceil(Math.sqrt(count))
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        const r = Math.floor(i / cols)
        const c = i % cols
        return [(c - cols / 2) * 2.5, 0, (r - cols / 2) * 2.5]
      })
    }
    if (selectedTemplate === 'event_driven_mesh') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i === 0) return [-3.5, 0, -1]
        if (i === 1) return [-3.5, 0, 1]
        if (i === 2) return [0, 0, 0]
        if (i === 3) return [3.5, 0, -1.2]
        if (i === 4) return [3.5, 0, 1.2]
        return [0, 0, 2.5]
      })
    }
    if (selectedTemplate === 'cqrs_event_sourcing') {
      const half = Math.ceil(count / 2)
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i < half) return [(i - half / 2) * 3, 0, -1.8]
        return [((count - 1 - i) - half / 2) * 3, 0, 1.8]
      })
    }
    if (selectedTemplate === 'microservices_dag') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        const col = Math.floor(i / 2)
        const row = i % 2 === 0 ? 1.2 : -1.2
        return [(col - 1.5) * 3, 0, row]
      })
    }
    if (selectedTemplate === 'serverless_edge') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i === 0) return [-4, 0, 0]
        if (i === count - 1) return [4, 0, 0]
        const angle = ((i - 1) / Math.max(1, count - 2) - 0.5) * Math.PI * 0.8
        return [0, 0, Math.sin(angle) * 2.5]
      })
    }
    if (selectedTemplate === 'branching') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i === 0) return [-4, 0, 0]
        const b = i - 1
        const x = -1.5 + Math.floor(b / 2) * 2.8
        const z = b % 2 === 0 ? 1.8 : -1.8
        return [x, 0, z]
      })
    }

    // Default linear pipeline
    const spacing = 2.4
    return Array.from({ length: count }, (_, index): [number, number, number] => [
      index * spacing - ((count - 1) * spacing) / 2,
      0,
      0,
    ])
  }, [stageCount, selectedTemplate, sugiyamaPositions, stages, nodes])

  // Compute camera fit whenever node positions change
  const cameraFit = useMemo(() => {
    return computeCameraFit(positions)
  }, [positions])

  // Trigger auto-fit on mount and when stage count or positions change
  useEffect(() => {
    setFitTrigger((c) => c + 1)
  }, [positions])

  // Effective connections
  const effectiveConnections = useMemo(() => {
    if (connections && connections.length > 0) {
      return connections.map((c) => {
        let fromIdx = typeof c.from === 'number' ? c.from : stages.findIndex((s, i) => s.id === c.from || s.title === c.from || s.node_id === c.from || s.focus_node_ids?.includes(c.from as string) || nodes?.[i]?.id === c.from)
        let toIdx = typeof c.to === 'number' ? c.to : stages.findIndex((s, i) => s.id === c.to || s.title === c.to || s.node_id === c.to || s.focus_node_ids?.includes(c.to as string) || nodes?.[i]?.id === c.to)
        if (fromIdx < 0) fromIdx = 0
        if (toIdx < 0) toIdx = Math.min(1, stageCount - 1)
        return { fromIdx, toIdx, protocol: c.protocol, latencyMs: c.latencyMs }
      })
    }
    return Array.from({ length: Math.max(0, stageCount - 1) }, (_, i) => ({
      fromIdx: i,
      toIdx: i + 1,
      protocol: undefined as string | undefined,
      latencyMs: undefined as number | undefined,
    }))
  }, [connections, stageCount, stages, nodes])

  const failStartRef = useRef<number | null>(null)
  useEffect(() => {
    failStartRef.current = chaosState.nodeFailed ? performance.now() : null
  }, [chaosState.nodeFailed])

  const { affectedConduits, downstreamSet, walkerConduits, backupPos } = useMemo(() => {
    const affected: AffectedConduit[] = []
    const downstream = new Set<number>()
    const allWalkers: AffectedConduit[] = []

    for (const c of effectiveConnections) {
      const p1 = positions[c.fromIdx]
      const p2 = positions[c.toIdx]
      if (!p1 || !p2) continue
      const lift = isAsyncQueueProtocol(c.protocol) ? MOTION.conduit.liftAsync : MOTION.conduit.liftDefault
      allWalkers.push({ fromPos: p1, toPos: p2, lift })
      if (c.fromIdx === activeIdx || c.toIdx === activeIdx) {
        affected.push({ fromPos: p1, toPos: p2, lift })
        if (c.fromIdx === activeIdx && c.toIdx !== activeIdx) downstream.add(c.toIdx)
        if (c.toIdx === activeIdx && c.fromIdx !== activeIdx) downstream.add(c.fromIdx)
      }
    }
    const backupIdx = stageCount > 1 ? (activeIdx + 1) % stageCount : -1
    const bPos = backupIdx >= 0 ? positions[backupIdx] || null : null
    return {
      affectedConduits: affected,
      downstreamSet: downstream,
      walkerConduits: allWalkers,
      backupPos: bPos,
    }
  }, [effectiveConnections, positions, activeIdx, stageCount])

  const handleFit = useCallback(() => setFitTrigger((c) => c + 1), [])
  const handleReset = useCallback(() => setResetTrigger((c) => c + 1), [])
  const handleZoomIn = useCallback(() => setZoomAction((z) => ({ type: 'in', count: z.count + 1 })), [])
  const handleZoomOut = useCallback(() => setZoomAction((z) => ({ type: 'out', count: z.count + 1 })), [])

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-b from-[#040913] via-[#06101F] to-[#0B1C31] overflow-hidden select-none ${className}`}
      data-testid="studio-canvas-viewport"
    >
      {/* Screen Reader Alternative */}
      <div className="sr-only" aria-live="polite">
        Architecture 3D Graph: {stageCount} stages, {effectiveConnections.length} conduits.
        Active stage: {stages[activeIdx]?.title || `Stage ${activeIdx + 1}`}.
        Stages: {stages.map((s, i) => `0${i + 1}: ${s.title}`).join(', ')}.
      </div>

      {/* Floating CAD View Controls Cluster (Top Left) */}
      <ViewControls
        onFitToView={handleFit}
        onResetView={handleReset}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((g) => !g)}
        className="absolute top-4 left-4"
      />

      {/* Floating Top-Down Minimap (Bottom Left) */}
      {stageCount > 0 && (
        <Minimap
          positions={positions}
          stages={stages}
          activeIdx={activeIdx}
          onSelectStage={onSelectStage}
          connections={effectiveConnections}
          className="absolute bottom-4 left-4 hidden sm:block"
        />
      )}

      {/* Legible Chapter Caption Overlay (Bottom Right, clear of rails & minimap) */}
      {stageCount > 0 && activeIdx >= 0 && stages[activeIdx]?.description && (
        <div
          className="pointer-events-none absolute bottom-4 right-4 z-20 max-w-xs sm:max-w-sm rounded-sm border border-signal-cyan/35 bg-[#081524]/92 px-3.5 py-2.5 shadow-xl backdrop-blur-sm"
          data-testid="chapter-caption-overlay"
        >
          <div className="font-mono text-[9px] uppercase tracking-widest text-brass font-bold mb-0.5">
            Step {activeIdx + 1} of {stageCount}
          </div>
          <p className="font-body text-[11px] text-chalk-line/90 line-clamp-2 leading-relaxed">
            {stages[activeIdx].description}
          </p>
        </div>
      )}

      {/* Empty State when no stages exist */}
      {stageCount === 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-6 bg-[#050C16]/90">
          <div className="max-w-md w-full p-8 rounded-sm border border-chalk-line/25 bg-[#081524] text-center shadow-2xl">
            <div className="w-12 h-12 mx-auto mb-4 rounded-sm border border-signal-cyan/40 bg-signal-cyan/10 flex items-center justify-center text-signal-cyan font-mono text-xl">
              ✦
            </div>
            <h3 className="font-heading text-lg font-bold uppercase tracking-wider text-chalk-line mb-2">
              No Stages in Scene
            </h3>
            <p className="font-body text-xs text-chalk-line/60 mb-6 leading-relaxed">
              Start by describing your architecture in natural language or manually add your first system component.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenGenerate}
                data-testid="empty-state-generate-btn"
                className="w-full sm:w-auto px-4 py-2 bg-signal-cyan text-blueprint-ink font-mono text-xs uppercase tracking-widest font-bold rounded-sm hover:bg-signal-cyan/90 transition-all shadow-lg"
              >
                ✦ Generate from Prompt
              </button>
              <button
                type="button"
                onClick={onAddStage}
                data-testid="empty-state-add-btn"
                className="w-full sm:w-auto px-4 py-2 border border-brass/50 text-brass font-mono text-xs uppercase tracking-widest font-bold rounded-sm hover:bg-brass/10 transition-all"
              >
                + Add First Stage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3D WebGL Canvas */}
      <Canvas
        dpr={tierConfig.dpr}
        gl={{ alpha: true, antialias: tierConfig.antialias, powerPreference: 'high-performance' }}
        camera={{ position: cameraFit.position, fov: cameraFit.fov }}
      >
        <ambientLight intensity={0.68} />
        <directionalLight position={[12, 16, 12]} intensity={1.35} />
        <pointLight position={[-10, -10, -10]} intensity={0.4} color="#4CB8C4" />

        {/* Distance Fog: Nodes naturally recede into blueprint dark background */}
        <fog attach="fog" args={['#050C16', cameraFit.distance * 0.85, cameraFit.distance * 3.5]} />

        {/* Phase C: Tier-gated Environment lighting & ContactShadows (high tier only) */}
        {tierConfig.tier === 'high' && hasWebGL && (
          <>
            <Environment preset="city" />
            <ContactShadows
              position={[cameraFit.center[0], cameraFit.gridY + 0.01, cameraFit.center[2]]}
              opacity={0.42}
              scale={Math.max(18, cameraFit.gridSize)}
              blur={2.2}
              far={6}
            />
            <AmbientDustParticles center={cameraFit.center} reducedMotion={reducedMotion} />
          </>
        )}

        {/* Dynamic Grid Floor with breathing opacity and scan ring */}
        {showGrid && (
          <DynamicFloor
            gridSize={cameraFit.gridSize}
            gridY={cameraFit.gridY}
            center={cameraFit.center}
            trafficRps={chaosState.trafficRps}
            reducedMotion={reducedMotion}
          />
        )}

        {/* Camera Rig & Orbit Controls with Catmull-Rom gliding */}
        <CameraRig
          fitResult={cameraFit}
          fitTrigger={fitTrigger}
          zoomAction={zoomAction}
          resetTrigger={resetTrigger}
          reducedMotion={reducedMotion}
          stagePositions={positions}
          activeIdx={activeIdx}
        />

        {/* 3D Actor Sculptures */}
        {positions.map((pos, i) => {
          const stg = stages[i]
          const isFailed = chaosState.nodeFailed && i === activeIdx
          const stageId = stg?.id || `stage_${i}`
          const isHighlighted = highlightedNodeIds?.includes(stageId) || highlightedNodeIds?.includes(stg?.title)
          const linkedNode =
            (stg?.node_id && nodeById.get(stg.node_id)) ||
            (stg?.focus_node_ids?.[0] && nodeById.get(stg.focus_node_ids[0])) ||
            nodes[i]
          const rawKind =
            stg?.kind ||
            (linkedNode?.meta?.kind as string | undefined) ||
            linkedNode?.node_type
          const kind = resolveActorKind(rawKind, stg?.title || linkedNode?.label)
          const rawAction =
            stg?.action ||
            (stg?.camera_keyframe?.action as string | undefined) ||
            (linkedNode?.meta?.action as string | undefined)
          const action = resolveChapterAction(rawAction, i, `${stg?.title || ''} ${stg?.description || ''}`)

          return (
            <group key={`node-wrap-${stageId}`}>
              <StageNodeMesh
                pos={pos}
                stageIndex={i}
                stageId={stageId}
                stageCount={stageCount}
                title={stg?.title || `Stage ${i + 1}`}
                description={stg?.description}
                kind={kind}
                action={action}
                isActive={i === activeIdx}
                isNearActive={Math.abs(i - activeIdx) <= 1}
                isFailed={isFailed}
                isDownstreamFailed={chaosState.nodeFailed && downstreamSet.has(i)}
                isHighlighted={isHighlighted}
                color={stg?.color || '#4CB8C4'}
                onClick={() => onSelectStage(i)}
                reducedMotion={reducedMotion}
              />
              {(tierConfig.tier === 'high' || tierConfig.tier === 'mid') && (
                <ActorGroundRing
                  pos={pos}
                  color={isFailed ? '#D9415D' : stg?.color || '#4CB8C4'}
                  action={action}
                  isActive={i === activeIdx}
                  reducedMotion={reducedMotion}
                />
              )}
            </group>
          )
        })}

        {/* Animated Curved Conduits with Protocol Colors */}
        {effectiveConnections.map((conn, i) => {
          const p1 = positions[conn.fromIdx]
          const p2 = positions[conn.toIdx]
          if (!p1 || !p2) return null
          const isHighTraffic = chaosState.trafficRps > 5000
          const protocolColor = conn.protocol ? getProtocolColor(conn.protocol) : (isHighTraffic ? '#D97706' : '#4CB8C4')
          const isAsyncQueue = isAsyncQueueProtocol(conn.protocol)
          const lift = isAsyncQueue ? MOTION.conduit.liftAsync : MOTION.conduit.liftDefault

          // Midpoint for async queue decoration
          const midCp = computeConduitControlPoint(p1, p2, lift)

          return (
            <group key={`conn-${i}-${conn.fromIdx}-${conn.toIdx}`}>
              <CurvedConduit
                p1={p1}
                p2={p2}
                protocolColor={protocolColor}
                isHighTraffic={isHighTraffic}
                lift={lift}
                index={i}
                reducedMotion={reducedMotion}
              />

              {isAsyncQueue && (
                <mesh position={midCp} rotation={[Math.PI / 4, 0, 0]}>
                  <torusGeometry args={[0.35, 0.04, 8, 20]} />
                  <meshStandardMaterial color="#D97706" emissive="#D97706" emissiveIntensity={2} />
                </mesh>
              )}
            </group>
          )
        })}

        {/* Instanced Packet Streams */}
        {effectiveConnections.length > 0 && (
          <PacketStreamsInstanced
            connections={effectiveConnections}
            positions={positions}
            chaosState={chaosState}
            activeIdx={activeIdx}
            reducedMotion={reducedMotion}
          />
        )}

        {/* Phase E1: Instanced Walkers along conduits (max 3 visible) */}
        {walkerConduits.length > 0 && !chaosState.nodeFailed && (
          <ConduitWalkersInstanced
            conduits={walkerConduits}
            color="#4CB8C4"
            reducedMotion={reducedMotion}
          />
        )}

        {/* Phase B2: Break-it Fragment Burst, Red Conduit Ripples & Backup Ring Pulse */}
        {chaosState.nodeFailed && positions[activeIdx] && (
          <FailureBurstAndRipples
            failedPos={positions[activeIdx]}
            backupPos={backupPos}
            affectedConduits={affectedConduits}
            failStartRef={failStartRef}
            reducedMotion={reducedMotion}
          />
        )}

        {/* Selective Bloom strictly on high performance tier */}
        {hasWebGL && tierConfig.bloom && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.55} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  )
}

export default CanvasViewport
