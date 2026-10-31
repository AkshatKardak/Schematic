/**
 * CanvasViewport.tsx — Interactive 3D CAD Architecture Viewport
 * ─────────────────────────────────────────────────────────────
 * R3F Viewport with deterministic auto-framing, dynamic grid floor,
 * protocol-colored Catmull-Rom conduits, animated packets, LOD labels,
 * view controls cluster, orthographic minimap, and CAD empty state.
 */

import React, { useMemo, useRef, useEffect, useState, useCallback } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, OrbitControls, Html } from '@react-three/drei'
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
import { computeCameraFit } from './studio3DUtils'
import ViewControls from './ViewControls'
import Minimap from './Minimap'

interface CanvasViewportProps {
  stages: { id?: string; title: string; description?: string; color?: string }[]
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

/**
 * 3D Stage Node Mesh with wireframe cage, luminous core, and non-overlapping LOD HTML label
 */
function StageNodeMesh({
  pos,
  stageIndex,
  title,
  description,
  isActive,
  isFailed,
  isHighlighted,
  color,
  onClick,
}: {
  pos: [number, number, number]
  stageIndex: number
  title: string
  description?: string
  isActive: boolean
  isFailed: boolean
  isHighlighted?: boolean
  color: string
  onClick: () => void
}) {
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * (isActive || isHighlighted ? 0.75 : 0.2)
    }
  })

  const nodeColor = isFailed || isHighlighted ? '#D9415D' : isActive ? '#4CB8C4' : color || '#C9D6E3'

  return (
    <group position={pos} onClick={(e) => { e.stopPropagation(); onClick() }}>
      {/* Outer Rotating Wireframe Cage */}
      <mesh ref={meshRef}>
        <boxGeometry args={[0.72, 0.72, 0.72]} />
        <meshBasicMaterial
          color={nodeColor}
          wireframe
          transparent
          opacity={isActive || isHighlighted ? 0.95 : 0.45}
        />
      </mesh>

      {/* Inner Solid Chassis Core */}
      <mesh>
        <boxGeometry args={[0.42, 0.42, 0.42]} />
        <meshStandardMaterial
          color={nodeColor}
          emissive={nodeColor}
          emissiveIntensity={isHighlighted ? 1.6 : isActive ? 0.9 : 0.25}
          roughness={0.25}
          metalness={0.8}
        />
      </mesh>

      {/* Floating 3D HTML Billboard Label (Truncated with full title tooltip on hover) */}
      <Html position={[0, 0.85, 0]} center distanceFactor={10} zIndexRange={[100, 0]}>
        <div
          onClick={(e) => { e.stopPropagation(); onClick() }}
          title={description ? `${title} — ${description}` : title}
          className={`cursor-pointer px-2.5 py-1.5 rounded-sm border whitespace-nowrap transition-all duration-200 select-none group ${
            isHighlighted
              ? 'bg-red-950/95 border-red-500 text-red-300 shadow-[0_0_20px_rgba(217,65,93,0.8)] animate-pulse'
              : isActive
              ? 'bg-[#081726]/95 border-signal-cyan text-signal-cyan shadow-[0_0_15px_rgba(76,184,196,0.5)] ring-1 ring-signal-cyan/40'
              : 'bg-[#081524]/85 border-chalk-line/20 text-chalk-line/80 hover:border-chalk-line/40 hover:text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className="font-mono text-[9px] uppercase tracking-widest text-brass font-bold">
              0{stageIndex + 1}
            </span>
            {isActive && <span className="w-1.5 h-1.5 rounded-full bg-signal-cyan animate-pulse" />}
          </div>
          <div className="font-display text-[11px] font-semibold text-chalk-line truncate max-w-[130px] leading-tight">
            {title || `Stage ${stageIndex + 1}`}
          </div>
          {isHighlighted && (
            <div className="font-mono text-[8px] uppercase tracking-wider text-red-400 font-bold mt-0.5">
              ⚠️ RADAR FINDING
            </div>
          )}
          {isFailed && (
            <div className="font-mono text-[8px] uppercase tracking-wider text-oxide-red font-bold animate-pulse mt-0.5">
              ⚡ SIMULATED OUTAGE
            </div>
          )}
        </div>
      </Html>
    </group>
  )
}

/**
 * Data packet stream traveling between two nodes along an edge
 */
function ConnectionPacket({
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

  useFrame((_, delta) => {
    if (!meshRef.current || reducedMotion) return
    progressRef.current = (progressRef.current + delta * speed) % 1
    meshRef.current.position.copy(curve.getPoint(progressRef.current))
  })

  return (
    <mesh ref={meshRef} position={curve.getPoint(reducedMotion ? 0.5 : 0)}>
      <sphereGeometry args={[0.11, 8, 8]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.5} />
    </mesh>
  )
}

/**
 * Controller inside R3F that responds to Fit, Reset, and Zoom actions
 */
function CameraRig({
  fitResult,
  fitTrigger,
  zoomAction,
  resetTrigger,
}: {
  fitResult: ReturnType<typeof computeCameraFit>
  fitTrigger: number
  zoomAction: { type: 'in' | 'out'; count: number }
  resetTrigger: number
}) {
  let camera: any = null
  try {
    const three = useThree()
    camera = three?.camera
  } catch {
    // In mock testing environments where useThree is not provided
  }
  const controlsRef = useRef<OrbitControlsImpl>(null)

  // Auto-fit to bounding box whenever triggered or nodes change
  useEffect(() => {
    if (!camera) return
    camera.position.set(...fitResult.position)
    camera.lookAt(...fitResult.center)
    if (controlsRef.current) {
      controlsRef.current.target.set(...fitResult.center)
      controlsRef.current.update()
    }
  }, [fitTrigger, fitResult, camera])

  // Reset Camera View
  useEffect(() => {
    if (!resetTrigger || !camera) return
    camera.position.set(...fitResult.position)
    camera.lookAt(...fitResult.center)
    if (controlsRef.current) {
      controlsRef.current.target.set(...fitResult.center)
      controlsRef.current.update()
    }
  }, [resetTrigger, fitResult, camera])

  // Zoom In / Zoom Out actions
  useEffect(() => {
    if (!zoomAction.count || !camera) return
    const factor = zoomAction.type === 'in' ? 0.8 : 1.25
    camera.position.x *= factor
    camera.position.y *= factor
    camera.position.z *= factor
    if (controlsRef.current) {
      controlsRef.current.update()
    }
  }, [zoomAction, camera])

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.06}
      maxPolarAngle={Math.PI / 2 + 0.05}
      minDistance={2.5}
      maxDistance={60}
    />
  )
}

export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  stages,
  activeIdx,
  onSelectStage,
  selectedTemplate,
  chaosState,
  highlightedNodeIds = [],
  connections = [],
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

  // Sugiyama 3D Layout calculation when template is DAG or when explicit connections exist
  const sugiyamaPositions = useMemo(() => {
    if (selectedTemplate !== 'microservices_dag' && (!connections || connections.length === 0)) {
      return null
    }
    const gNodes = stages.map((s, idx) => ({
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
  }, [stages, connections, selectedTemplate])

  // 3D Node positions by parametric topology
  const positions = useMemo(() => {
    const count = Math.max(stageCount, 1)
    if (sugiyamaPositions) {
      return Array.from({ length: count }, (_, idx): [number, number, number] => {
        const id = stages[idx]?.id || `stage_${idx}`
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
  }, [stageCount, selectedTemplate, sugiyamaPositions, stages])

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
        let fromIdx = typeof c.from === 'number' ? c.from : stages.findIndex((s) => s.id === c.from || s.title === c.from)
        let toIdx = typeof c.to === 'number' ? c.to : stages.findIndex((s) => s.id === c.to || s.title === c.to)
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
  }, [connections, stageCount, stages])

  const handleFit = useCallback(() => setFitTrigger((c) => c + 1), [])
  const handleReset = useCallback(() => setResetTrigger((c) => c + 1), [])
  const handleZoomIn = useCallback(() => setZoomAction((z) => ({ type: 'in', count: z.count + 1 })), [])
  const handleZoomOut = useCallback(() => setZoomAction((z) => ({ type: 'out', count: z.count + 1 })), [])

  return (
    <div
      className={`relative w-full h-full bg-[#050C16] overflow-hidden select-none ${className}`}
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
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        camera={{ position: cameraFit.position, fov: cameraFit.fov }}
      >
        <ambientLight intensity={0.65} />
        <directionalLight position={[12, 16, 12]} intensity={1.3} />
        <pointLight position={[-10, -10, -10]} intensity={0.4} color="#4CB8C4" />

        {/* Distance Fog: Nodes naturally recede into blueprint dark background */}
        <fog attach="fog" args={['#050C16', cameraFit.distance * 0.85, cameraFit.distance * 3.5]} />

        {/* Dynamic Grid Floor matching graph size */}
        {showGrid && (
          <gridHelper
            args={[cameraFit.gridSize, cameraFit.gridSize, '#4CB8C4', '#152A3E']}
            position={[cameraFit.center[0], cameraFit.gridY, cameraFit.center[2]]}
          />
        )}

        {/* Camera Rig & Orbit Controls with Auto-Fit */}
        <CameraRig
          fitResult={cameraFit}
          fitTrigger={fitTrigger}
          zoomAction={zoomAction}
          resetTrigger={resetTrigger}
        />

        {/* 3D Nodes */}
        {positions.map((pos, i) => {
          const isFailed = chaosState.nodeFailed && i === activeIdx
          const stageId = stages[i]?.id || `stage_${i}`
          const isHighlighted = highlightedNodeIds?.includes(stageId) || highlightedNodeIds?.includes(stages[i]?.title)

          return (
            <StageNodeMesh
              key={`node-${i}`}
              pos={pos}
              stageIndex={i}
              title={stages[i]?.title || `Stage ${i + 1}`}
              description={stages[i]?.description}
              isActive={i === activeIdx}
              isFailed={isFailed}
              isHighlighted={isHighlighted}
              color={stages[i]?.color || '#4CB8C4'}
              onClick={() => onSelectStage(i)}
            />
          )
        })}

        {/* Animated Conduits with Protocol Colors and Packet Streams */}
        {effectiveConnections.map((conn, i) => {
          const p1 = positions[conn.fromIdx]
          const p2 = positions[conn.toIdx]
          if (!p1 || !p2) return null
          const isHighTraffic = chaosState.trafficRps > 5000
          const protocolColor = conn.protocol ? getProtocolColor(conn.protocol) : (isHighTraffic ? '#D97706' : '#4CB8C4')
          const speed = getPacketSpeedFromLatency(conn.latencyMs, conn.protocol)
          const isAsyncQueue = isAsyncQueueProtocol(conn.protocol)
          const mid: [number, number, number] = [
            (p1[0] + p2[0]) / 2,
            (p1[1] + p2[1]) / 2 + 0.1,
            (p1[2] + p2[2]) / 2,
          ]

          return (
            <group key={`conn-${i}-${conn.fromIdx}-${conn.toIdx}`}>
              <Line
                points={[p1, p2]}
                color={protocolColor}
                lineWidth={isHighTraffic ? 2.5 : 1.5}
                transparent
                opacity={0.8}
              />
              <ConnectionPacket
                p1={p1}
                p2={p2}
                color={protocolColor}
                speed={speed}
                reducedMotion={reducedMotion}
              />
              {isAsyncQueue && (
                <mesh position={mid} rotation={[Math.PI / 4, 0, 0]}>
                  <torusGeometry args={[0.35, 0.04, 8, 20]} />
                  <meshStandardMaterial color="#D97706" emissive="#D97706" emissiveIntensity={2} />
                </mesh>
              )}
            </group>
          )
        })}
      </Canvas>
    </div>
  )
}
export default CanvasViewport
