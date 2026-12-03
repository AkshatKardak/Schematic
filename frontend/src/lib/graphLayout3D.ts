/**
 * graphLayout3D.ts — Sugiyama Topological 3D Graph Layout & Animation Engine (C3)
 * ─────────────────────────────────────────────────────────────────────────────
 * Implements:
 * 1. Sugiyama-style topological layered layout in 3D:
 *    - Longest-path depth calculation from ingress nodes (in-degree 0 or client/gateway types).
 *    - Barycentre heuristic ordering per layer to minimize edge crossings.
 *    - Spatial 3D coordinates: layer spacing along Z (or X), rank along Y, and depth curvature along X (or Z).
 * 2. Dynamic camera keyframe path derived from stages and focus_node_ids:
 *    - Centroid and bounding-sphere calculation for active stage nodes.
 *    - Smooth orbital vantage positioning per stage.
 * 3. Protocol colors & latency-derived packet speeds:
 *    - HTTPS (#4CB8C4), gRPC (#A67C3D), SQL (#6E8B5C), AMQP/Kafka (#D97706).
 *    - Speed inversely proportional to latency: speed = clamp(k / sqrt(latencyMs), min, max).
 * 4. Async queue/buffer detection for AMQP/Kafka protocols.
 * 5. Focus dimming & reduced-motion support.
 */

import * as THREE from 'three'

export interface GraphNodeInput {
  id: string
  label: string
  type?: string
  sublabel?: string
  description?: string
  latencyMs?: number
  color?: string
  size?: number
}

export interface GraphEdgeInput {
  id?: string
  from: string
  to: string
  protocol?: string
  latencyMs?: number
  label?: string
  type?: string
}

export interface GraphStageInput {
  id?: string
  title: string
  description?: string
  focusNodeIds?: string[]
  nodes?: Array<GraphNodeInput | string>
  connections?: GraphEdgeInput[]
}

export interface PositionedNode extends GraphNodeInput {
  pos: [number, number, number]
  layer: number
  rank: number
  color: string
  size: number
}

export interface PositionedEdge extends GraphEdgeInput {
  p1: [number, number, number]
  p2: [number, number, number]
  color: string
  speed: number
  isAsyncQueue: boolean
}

export interface CameraCorridorConstraint {
  occupiedSide: 'left' | 'right'
  minNdcX?: number
  fovDeg?: number
  aspects?: number[]
}

export interface CameraKeyframe {
  pos: THREE.Vector3
  tgt: THREE.Vector3
  focusNodeIds: Set<string>
  stageTitle?: string
  corridor?: CameraCorridorConstraint
}

// ─── Protocol Color Tokens (Adhering to Blueprint Specs) ───────────────────
export const PROTOCOL_COLORS = {
  https: '#4CB8C4', // signal-cyan (REST, HTTPS, HTTP, Web)
  grpc:  '#A67C3D', // brass (gRPC, Protobuf, RPC)
  sql:   '#6E8B5C', // sage/chalk green (SQL, PostgreSQL, ACID storage)
  queue: '#D97706', // amber (AMQP, Kafka, RabbitMQ, MQTT, Event streams)
  other: '#C9D6E3', // chalk-line default
} as const

/**
 * Maps a network protocol string to its designated blueprint color.
 */
export function getProtocolColor(protocol?: string): string {
  if (!protocol) return PROTOCOL_COLORS.https
  const p = protocol.trim().toLowerCase()
  if (p.includes('grpc') || p.includes('proto') || p.includes('rpc') || p.includes('manual') || p.includes('approval')) {
    return PROTOCOL_COLORS.grpc
  }
  if (p.includes('sql') || p.includes('postgres') || p.includes('db') || p.includes('acid') || p.includes('table') || p.includes('batch')) {
    return PROTOCOL_COLORS.sql
  }
  if (p.includes('kafka') || p.includes('amqp') || p.includes('queue') || p.includes('mqtt') || p.includes('event') || p.includes('pubsub') || p.includes('cdc') || p.includes('rabbit') || p.includes('sync') || p.includes('async')) {
    return PROTOCOL_COLORS.queue
  }
  if (p.includes('http') || p.includes('https') || p.includes('rest') || p.includes('api') || p.includes('web') || p.includes('notification')) {
    return PROTOCOL_COLORS.https
  }
  return PROTOCOL_COLORS.other
}

/**
 * Computes packet speed inversely proportional to latency (ms).
 * Cache/in-memory (1-5ms) -> fast (0.35-0.45)
 * Service RPC (15-50ms) -> medium (0.20-0.28)
 * Database / External (100-300ms) -> slow (0.08-0.15)
 */
export function getPacketSpeedFromLatency(latencyMs?: number, protocol?: string): number {
  if (latencyMs && latencyMs > 0) {
    // Speed inversely proportional to sqrt of latency
    const normalized = 1.0 / Math.sqrt(Math.max(1, latencyMs))
    return Math.max(0.08, Math.min(0.45, normalized * 1.2))
  }

  // Fallback defaults by protocol family
  const p = (protocol || '').toLowerCase()
  if (p.includes('redis') || p.includes('cache') || p.includes('mem')) return 0.38
  if (p.includes('grpc')) return 0.26
  if (p.includes('kafka') || p.includes('amqp')) return 0.20
  if (p.includes('sql')) return 0.16
  return 0.22
}

/**
 * Checks whether an edge or protocol represents an asynchronous queuing mechanism.
 */
export function isAsyncQueueProtocol(protocol?: string, edgeType?: string): boolean {
  const text = `${protocol || ''} ${edgeType || ''}`.toLowerCase()
  return (
    text.includes('kafka') ||
    text.includes('amqp') ||
    text.includes('queue') ||
    text.includes('mqtt') ||
    text.includes('buffer') ||
    text.includes('topic')
  )
}

// ─── Sugiyama-Style Topological Layered Layout in 3D ───────────────────────
export interface SugiyamaLayoutOptions {
  layerSpacing?: number // Distance between topological layers (default: 12)
  rankSpacing?: number  // Vertical distance between nodes in same layer (default: 4.5)
  depthSpan?: number    // Lateral X spread / curvature for 3D depth (default: 6)
  primaryAxis?: 'z' | 'x'
}

/**
 * Computes a Sugiyama-style topological layered 3D layout for a directed graph:
 * 1. Computes longest-path depth from ingress nodes (in-degree 0 or ingress/client types).
 * 2. Groups nodes into topological layers V_0, V_1, ... V_k.
 * 3. Sorts nodes within each layer using the barycentre heuristic to minimise edge crossings.
 * 4. Assigns 3D coordinates with curvature to avoid flat 2D occlusion.
 */
export function computeSugiyamaLayout3D(
  nodes: GraphNodeInput[],
  edges: GraphEdgeInput[],
  options: SugiyamaLayoutOptions = {}
): {
  nodes: PositionedNode[]
  edges: PositionedEdge[]
  nodePositions: Map<string, [number, number, number]>
} {
  const {
    layerSpacing = 12,
    rankSpacing = 4.2,
    depthSpan = 5.5,
    primaryAxis = 'z',
  } = options

  if (nodes.length === 0) {
    return { nodes: [], edges: [], nodePositions: new Map() }
  }

  const nodeMap = new Map<string, GraphNodeInput>()
  const adj = new Map<string, string[]>()
  const revAdj = new Map<string, string[]>()
  const inDegree = new Map<string, number>()

  for (const n of nodes) {
    nodeMap.set(n.id, n)
    adj.set(n.id, [])
    revAdj.set(n.id, [])
    inDegree.set(n.id, 0)
  }

  for (const e of edges) {
    if (nodeMap.has(e.from) && nodeMap.has(e.to) && e.from !== e.to) {
      adj.get(e.from)!.push(e.to)
      revAdj.get(e.to)!.push(e.from)
      inDegree.set(e.to, (inDegree.get(e.to) || 0) + 1)
    }
  }

  // 1. Identify Ingress Nodes (in-degree 0 or explicit client/gateway types)
  const ingressNodes: string[] = []
  for (const [id, deg] of inDegree.entries()) {
    const node = nodeMap.get(id)
    const type = (node?.type || '').toLowerCase()
    if (deg === 0 || type === 'client' || type === 'ingress' || type === 'gateway' || type === 'user') {
      ingressNodes.push(id)
    }
  }

  if (ingressNodes.length === 0 && nodes.length > 0) {
    ingressNodes.push(nodes[0].id)
  }

  // 2. Compute Longest-Path Layer Assignment (topological depth)
  const nodeLayer = new Map<string, number>()
  for (const n of nodes) {
    nodeLayer.set(n.id, 0)
  }

  // Multi-pass longest path with cycle safeguard (limit to nodes.length iterations)
  const maxIterations = Math.max(1, nodes.length)
  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false
    for (const e of edges) {
      if (!nodeMap.has(e.from) || !nodeMap.has(e.to)) continue
      const fromL = nodeLayer.get(e.from) || 0
      const toL = nodeLayer.get(e.to) || 0
      if (toL < fromL + 1) {
        nodeLayer.set(e.to, fromL + 1)
        changed = true
      }
    }
    if (!changed) break
  }

  // Group nodes into layers
  const layerGroups = new Map<number, string[]>()
  let maxLayer = 0
  for (const [id, l] of nodeLayer.entries()) {
    maxLayer = Math.max(maxLayer, l)
    if (!layerGroups.has(l)) layerGroups.set(l, [])
    layerGroups.get(l)!.push(id)
  }

  // 3. Barycentre Heuristic: Sort nodes in layer i by average position of neighbors in layer i-1
  const nodeRankInLayer = new Map<string, number>()

  // Initialize layer 0 ranks
  const l0 = layerGroups.get(0) || []
  l0.forEach((id, idx) => nodeRankInLayer.set(id, idx))

  for (let l = 1; l <= maxLayer; l++) {
    const currentLayerNodes = layerGroups.get(l) || []
    const barycentres: { id: string; bary: number }[] = []

    for (const id of currentLayerNodes) {
      const preds = revAdj.get(id) || []
      const predRanks = preds
        .filter((p) => (nodeLayer.get(p) ?? 0) < l && nodeRankInLayer.has(p))
        .map((p) => nodeRankInLayer.get(p)!)

      const avg = predRanks.length > 0
        ? predRanks.reduce((sum, r) => sum + r, 0) / predRanks.length
        : 0

      barycentres.push({ id, bary: avg })
    }

    // Sort layer nodes by barycentre to minimize edge crossings
    barycentres.sort((a, b) => a.bary - b.bary)
    barycentres.forEach((item, idx) => {
      nodeRankInLayer.set(item.id, idx)
    })
    layerGroups.set(l, barycentres.map((b) => b.id))
  }

  // 4. Coordinate Assignment in 3D Space
  const nodePositions = new Map<string, [number, number, number]>()
  const positionedNodes: PositionedNode[] = []

  const totalLayers = maxLayer + 1

  for (let l = 0; l <= maxLayer; l++) {
    const layerNodes = layerGroups.get(l) || []
    const countInLayer = layerNodes.length

    // Primary flow axis coordinate (Z or X)
    const layerCoord = (l - (totalLayers - 1) / 2) * layerSpacing

    layerNodes.forEach((id, rank) => {
      const node = nodeMap.get(id)!
      // Vertical Y coordinate centered on 0
      const yCoord = (rank - (countInLayer - 1) / 2) * rankSpacing

      // Lateral curvature / depth offset: subtle alternating arc to prevent 2D flat occlusion
      const lateralOffset = countInLayer > 1
        ? (rank - (countInLayer - 1) / 2) * depthSpan
        : Math.sin(l * 1.2) * (depthSpan * 0.5)

      let pos: [number, number, number]
      if (primaryAxis === 'z') {
        // Flow advances negative-Z, lateral spreads along X
        pos = [lateralOffset, yCoord, -layerCoord]
      } else {
        // Flow advances positive-X, lateral spreads along Z
        pos = [layerCoord, yCoord, lateralOffset]
      }

      nodePositions.set(id, pos)

      // Fallback node color based on type or protocol
      const nodeType = (node.type || '').toLowerCase()
      let defaultColor = '#4CB8C4'
      if (nodeType === 'database' || nodeType === 'storage') defaultColor = '#6E8B5C'
      else if (nodeType === 'queue' || nodeType === 'event') defaultColor = '#D97706'
      else if (nodeType === 'service' || nodeType === 'api') defaultColor = '#A67C3D'
      else if (nodeType === 'client' || nodeType === 'gateway') defaultColor = '#4CB8C4'

      positionedNodes.push({
        ...node,
        pos,
        layer: l,
        rank,
        color: node.color || defaultColor,
        size: node.size || 1.6,
      })
    })
  }

  // 5. Build Positioned Edges with Protocol Colors & Latencies
  const positionedEdges: PositionedEdge[] = []
  edges.forEach((e, idx) => {
    const p1 = nodePositions.get(e.from)
    const p2 = nodePositions.get(e.to)
    if (!p1 || !p2) return

    const color = getProtocolColor(e.protocol)
    const speed = getPacketSpeedFromLatency(e.latencyMs, e.protocol)
    const isAsyncQueue = isAsyncQueueProtocol(e.protocol, e.type)

    positionedEdges.push({
      ...e,
      id: e.id || `edge_${idx}_${e.from}_${e.to}`,
      p1,
      p2,
      color,
      speed,
      isAsyncQueue,
    })
  })

  return {
    nodes: positionedNodes,
    edges: positionedEdges,
    nodePositions,
  }
}

// ─── Dynamic Camera Keyframes Derived from Stages ─────────────────────────
/**
 * Calculates smooth orbital camera vantage points for each narrative stage.
 * Focuses on active stage nodes or computes cluster centroid with safe orbital angles.
 */
function enforceCameraCorridor(
  pos: THREE.Vector3,
  tgt: THREE.Vector3,
  points: THREE.Vector3[],
  corridor: CameraCorridorConstraint,
): void {
  if (points.length === 0) return
  const fov = corridor.fovDeg ?? 52
  const aspects = corridor.aspects ?? [1.6, 16 / 9]
  const targetMinNdcX = corridor.minNdcX ?? 0.08
  const worldUp = new THREE.Vector3(0, 1, 0)
  const cam = new THREE.PerspectiveCamera(fov, aspects[0], 0.1, 1000)
  const proj = new THREE.Vector3()

  const dir = pos.clone().sub(tgt)
  const baseDist = Math.max(12, dir.length())
  dir.normalize()

  for (let scaleIter = 0; scaleIter < 7; scaleIter++) {
    const dist = baseDist * (1 + scaleIter * 0.45)
    pos.copy(tgt).addScaledVector(dir, dist)

    const forward = tgt.clone().sub(pos).normalize()
    const right = new THREE.Vector3().crossVectors(forward, worldUp)
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0)
    else right.normalize()

    let lo = 0
    let hi = dist * 1.5
    for (let step = 0; step < 14; step++) {
      const mid = (lo + hi) * 0.5
      const testTgt = tgt.clone().addScaledVector(right, corridor.occupiedSide === 'left' ? -mid : mid)
      cam.position.copy(pos)
      cam.lookAt(testTgt)
      cam.updateMatrixWorld()

      let minX = Infinity
      for (const aspect of aspects) {
        cam.aspect = aspect
        cam.updateProjectionMatrix()
        for (const pt of points) {
          proj.copy(pt).project(cam)
          if (proj.z >= -1 && proj.z <= 1) {
            minX = Math.min(minX, proj.x)
          }
        }
      }
      if (minX < targetMinNdcX) lo = mid
      else hi = mid
    }

    const finalTgt = tgt.clone().addScaledVector(right, corridor.occupiedSide === 'left' ? -hi : hi)
    cam.position.copy(pos)
    cam.lookAt(finalTgt)
    cam.updateMatrixWorld()

    let maxX = -Infinity
    let maxAbsY = 0
    let minXCheck = Infinity
    for (const aspect of aspects) {
      cam.aspect = aspect
      cam.updateProjectionMatrix()
      for (const pt of points) {
        proj.copy(pt).project(cam)
        minXCheck = Math.min(minXCheck, proj.x)
        maxX = Math.max(maxX, proj.x)
        maxAbsY = Math.max(maxAbsY, Math.abs(proj.y))
      }
    }

    if (minXCheck >= targetMinNdcX && maxX <= 0.94 && maxAbsY <= 0.85) {
      tgt.copy(finalTgt)
      return
    }
  }
}

export function deriveDynamicCameraKeyframes(
  stages: GraphStageInput[],
  nodePositions: Map<string, [number, number, number]>,
  allNodeIds: string[],
  options?: { corridor?: CameraCorridorConstraint },
): CameraKeyframe[] {
  const corridor = options?.corridor
  if (stages.length === 0 || nodePositions.size === 0) {
    // Default fallback overview keyframe
    const fallbackPos = new THREE.Vector3(0, 8, 25)
    const fallbackTgt = new THREE.Vector3(0, 0, 0)
    return [
      {
        pos: fallbackPos,
        tgt: fallbackTgt,
        focusNodeIds: new Set(allNodeIds),
        ...(corridor ? { corridor } : {}),
      },
    ]
  }

  const keyframes: CameraKeyframe[] = []

  // Global bounding centroid & padded point cloud (for corridor constraints)
  let sumAllX = 0, sumAllY = 0, sumAllZ = 0
  let countAll = 0
  const allPointsPadded: THREE.Vector3[] = []
  nodePositions.forEach(([x, y, z]) => {
    sumAllX += x
    sumAllY += y
    sumAllZ += z
    countAll++
    // Pad node radius (~2.2 world units for wireframe/torus) horizontally & vertically
    allPointsPadded.push(
      new THREE.Vector3(x - 2.2, y, z),
      new THREE.Vector3(x + 2.2, y, z),
      new THREE.Vector3(x, y + 2.2, z),
      new THREE.Vector3(x, y - 2.2, z),
    )
  })
  const globalCentroid = new THREE.Vector3(
    countAll > 0 ? sumAllX / countAll : 0,
    countAll > 0 ? sumAllY / countAll : 0,
    countAll > 0 ? sumAllZ / countAll : 0
  )

  stages.forEach((stage, idx) => {
    // 1. Determine focus node IDs for this stage
    const focusIds = new Set<string>()

    if (stage.focusNodeIds && stage.focusNodeIds.length > 0) {
      stage.focusNodeIds.forEach((id) => focusIds.add(id))
    } else if (stage.nodes && stage.nodes.length > 0) {
      stage.nodes.forEach((n) => {
        const id = typeof n === 'string' ? n : n.id
        focusIds.add(id)
      })
    } else if (stage.connections && stage.connections.length > 0) {
      stage.connections.forEach((c) => {
        focusIds.add(c.from)
        focusIds.add(c.to)
      })
    }

    // If still empty, distribute focus based on stage index fraction
    if (focusIds.size === 0 && allNodeIds.length > 0) {
      const step = Math.max(1, Math.floor(allNodeIds.length / stages.length))
      const start = (idx * step) % allNodeIds.length
      focusIds.add(allNodeIds[start])
      if (allNodeIds[start + 1]) focusIds.add(allNodeIds[start + 1])
    }

    // 2. Compute focus centroid
    let sumX = 0, sumY = 0, sumZ = 0, focusCount = 0
    let maxDistFromCentroid = 2
    const focusPointsPadded: THREE.Vector3[] = []

    focusIds.forEach((id) => {
      const p = nodePositions.get(id)
      if (p) {
        sumX += p[0]
        sumY += p[1]
        sumZ += p[2]
        focusCount++
        focusPointsPadded.push(
          new THREE.Vector3(p[0] - 2.2, p[1], p[2]),
          new THREE.Vector3(p[0] + 2.2, p[1], p[2]),
          new THREE.Vector3(p[0], p[1] + 2.2, p[2]),
          new THREE.Vector3(p[0], p[1] - 2.2, p[2]),
        )
      }
    })

    const target = focusCount > 0
      ? new THREE.Vector3(sumX / focusCount, sumY / focusCount, sumZ / focusCount)
      : globalCentroid.clone()

    // Calculate cluster radius
    focusIds.forEach((id) => {
      const p = nodePositions.get(id)
      if (p) {
        const d = target.distanceTo(new THREE.Vector3(...p))
        if (d > maxDistFromCentroid) maxDistFromCentroid = d
      }
    })

    // 3. Dynamic orbital angle advancing per stage (with elevation)
    const angle = idx * 0.75 + 0.35
    const distance = Math.max(9, maxDistFromCentroid * 2.2 + 5)
    const height = target.y + 3.8 + Math.sin(idx * 1.5) * 1.2

    const camPos = new THREE.Vector3(
      target.x + Math.sin(angle) * distance,
      height,
      target.z + Math.cos(angle) * distance
    )

    if (corridor) {
      const pointsToClear = idx === 0 || focusIds.size >= nodePositions.size ? allPointsPadded : focusPointsPadded
      enforceCameraCorridor(camPos, target, pointsToClear, corridor)
    }

    keyframes.push({
      pos: camPos,
      tgt: target,
      focusNodeIds: focusIds,
      stageTitle: stage.title,
      ...(corridor ? { corridor } : {}),
    })
  })

  // Append a high-altitude cluster overview keyframe at the end
  const overviewDist = Math.max(28, countAll * 3.5)
  const overviewPos = new THREE.Vector3(globalCentroid.x, globalCentroid.y + 22, globalCentroid.z + overviewDist)
  const overviewTgt = globalCentroid.clone()
  if (corridor) {
    enforceCameraCorridor(overviewPos, overviewTgt, allPointsPadded, corridor)
  }
  keyframes.push({
    pos: overviewPos,
    tgt: overviewTgt,
    focusNodeIds: new Set(allNodeIds),
    stageTitle: 'Architecture Overview',
    ...(corridor ? { corridor } : {}),
  })

  return keyframes
}
