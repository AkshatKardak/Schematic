/**
 * studio3DUtils.ts — 3D Camera Framing, Bounding Box & Grid Computation
 * ─────────────────────────────────────────────────────────────────────
 * Deterministic bounding box calculation and camera auto-fit calculations for CAD Studio.
 */

export interface BoundingBox3D {
  min: [number, number, number]
  max: [number, number, number]
  size: [number, number, number]
  center: [number, number, number]
  maxDim: number
}

export interface CameraFitResult {
  center: [number, number, number]
  position: [number, number, number]
  distance: number
  fov: number
  gridSize: number
  gridY: number
}

/**
 * Computes 3D axis-aligned bounding box from a collection of node positions.
 */
export function computeBoundingBox3D(positions: [number, number, number][]): BoundingBox3D {
  if (!positions || positions.length === 0) {
    return {
      min: [0, 0, 0],
      max: [0, 0, 0],
      size: [0, 0, 0],
      center: [0, 0, 0],
      maxDim: 1,
    }
  }

  let minX = Infinity, maxX = -Infinity
  let minY = Infinity, maxY = -Infinity
  let minZ = Infinity, maxZ = -Infinity

  for (const [x, y, z] of positions) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
    if (z < minZ) minZ = z
    if (z > maxZ) maxZ = z
  }

  const sizeX = maxX - minX
  const sizeY = maxY - minY
  const sizeZ = maxZ - minZ
  const maxDim = Math.max(sizeX, sizeY, sizeZ, 1)

  const center: [number, number, number] = [
    (minX + maxX) / 2,
    (minY + maxY) / 2,
    (minZ + maxZ) / 2,
  ]

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    size: [sizeX, sizeY, sizeZ],
    center,
    maxDim,
  }
}

/**
 * Computes optimal camera distance and position to frame the bounding box.
 * Guarantees nodes are never clipped and never lost in an empty void.
 */
export function computeCameraFit(
  positions: [number, number, number][],
  fov = 45,
  padding = 1.45
): CameraFitResult {
  const bbox = computeBoundingBox3D(positions)
  const fovRad = (fov * Math.PI) / 180

  // Calculate distance needed to fit maxDim at given vertical FOV
  const halfDim = bbox.maxDim / 2
  const baseDistance = halfDim / Math.tan(fovRad / 2)
  const distance = Math.max(baseDistance * padding, 5.0)

  // Camera positioned slightly above and back, angled towards the bounding box center
  const cameraPosition: [number, number, number] = [
    bbox.center[0],
    bbox.center[1] + distance * 0.42,
    bbox.center[2] + distance * 0.9,
  ]

  // Dynamic grid scaling: grid matches the graph footprint rather than a static 30x30
  const gridSize = Math.max(12, Math.ceil(bbox.maxDim * 2.2))
  // Grid floor sits just below the lowest node
  const gridY = bbox.min[1] - 0.85

  return {
    center: bbox.center,
    position: cameraPosition,
    distance,
    fov,
    gridSize,
    gridY,
  }
}

/**
 * Computes the entrance stagger delay in milliseconds for a stage node.
 */
export function computeEntranceDelay(index: number, staggerMs: number): number {
  return Math.max(0, index) * staggerMs
}

/**
 * Computes the vertical idle floating offset for a stage node.
 */
export function computeFloatOffset(
  index: number,
  elapsed: number,
  amplitude: number,
  period: number
): number {
  if (period <= 0) return 0
  return amplitude * Math.sin((elapsed / period) * 2 * Math.PI + index * 0.7)
}

/**
 * Computes evenly spaced packet phases along a conduit cycle.
 */
export function computePacketPhases(count: number): number[] {
  if (count <= 0) return []
  return Array.from({ length: count }, (_, i) => i / count)
}

/**
 * Computes the 3D control point for a Quadratic Bezier conduit curve with vertical lift.
 */
export function computeConduitControlPoint(
  p1: [number, number, number],
  p2: [number, number, number],
  lift: number
): [number, number, number] {
  return [
    (p1[0] + p2[0]) / 2,
    (p1[1] + p2[1]) / 2 + lift,
    (p1[2] + p2[2]) / 2,
  ]
}

/**
 * Computes the dynamic grid breathing frequency scaled by chaos traffic RPS.
 */
export function computeTrafficGridFrequency(
  trafficRps: number,
  minHz: number,
  maxHz: number
): number {
  const t = Math.min(1, Math.max(0, trafficRps / 10000))
  return minHz + t * (maxHz - minHz)
}

