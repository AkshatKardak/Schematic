/**
 * StudioSceneFX.tsx — Pooled, instanced, zero-allocation 3D effects for CanvasViewport:
 * - Phase B2: Failure fragment burst, red conduit ripples, backup ring pulse
 * - Phase C: Tier-gated ambient dust particles, action-keyed actor ground rings
 * - Phase E1: Instanced parcel/character walkers along conduits (max 3 visible)
 */

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { computeConduitControlPoint } from './studio3DUtils'
import { computeFailureSequence } from '../../lib/openingAssembly'
import type { ChapterAction } from '../../lib/storyMotion'

const tempObj = new THREE.Object3D()
const tempVecA = new THREE.Vector3()
const tempVecB = new THREE.Vector3()
const tempColor = new THREE.Color()

const FRAGMENT_COUNT = 24
const MAX_RIPPLES = 16
const DUST_COUNT = 80
const MAX_WALKERS = 3

// Pre-computed deterministic outward fragment directions (zero allocation)
const FRAGMENT_DIRS = new Float32Array(FRAGMENT_COUNT * 3)
for (let i = 0; i < FRAGMENT_COUNT; i++) {
  const theta = (i / FRAGMENT_COUNT) * Math.PI * 2 * 1.618
  const phi = 0.25 + ((i * 7) % 11) / 14
  const speed = 1.8 + ((i * 5) % 9) * 0.28
  FRAGMENT_DIRS[i * 3] = Math.cos(theta) * Math.cos(phi) * speed
  FRAGMENT_DIRS[i * 3 + 1] = Math.sin(phi) * speed * 1.2 + 0.5
  FRAGMENT_DIRS[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * speed
}

// Pre-computed deterministic dust particle anchors
const DUST_SEEDS = new Float32Array(DUST_COUNT * 4)
for (let i = 0; i < DUST_COUNT; i++) {
  DUST_SEEDS[i * 4] = (((i * 73) % 100) / 100 - 0.5) * 24
  DUST_SEEDS[i * 4 + 1] = (((i * 41) % 100) / 100) * 6 - 0.8
  DUST_SEEDS[i * 4 + 2] = (((i * 97) % 100) / 100 - 0.5) * 16
  DUST_SEEDS[i * 4 + 3] = 0.4 + ((i * 19) % 10) * 0.08
}

export interface AffectedConduit {
  fromPos: [number, number, number]
  toPos: [number, number, number]
  lift: number
}

export function FailureBurstAndRipples({
  failedPos,
  backupPos,
  affectedConduits,
  failStartRef,
  reducedMotion,
}: {
  failedPos: [number, number, number]
  backupPos: [number, number, number] | null
  affectedConduits: AffectedConduit[]
  failStartRef: React.MutableRefObject<number | null>
  reducedMotion: boolean
}) {
  const fragMeshRef = useRef<THREE.InstancedMesh>(null)
  const rippleMeshRef = useRef<THREE.InstancedMesh>(null)
  const backupRingRef = useRef<THREE.Mesh>(null)
  const backupRingMatRef = useRef<THREE.MeshBasicMaterial>(null)

  const curves = useMemo(() => {
    return affectedConduits.slice(0, MAX_RIPPLES).map((c) => {
      const p1 = new THREE.Vector3(...c.fromPos)
      const p2 = new THREE.Vector3(...c.toPos)
      const cp = computeConduitControlPoint(c.fromPos, c.toPos, c.lift)
      return new THREE.QuadraticBezierCurve3(p1, new THREE.Vector3(...cp), p2)
    })
  }, [affectedConduits])

  useFrame(() => {
    const startMs = failStartRef.current
    const failElapsedS = startMs !== null ? (performance.now() - startMs) / 1000 : 0
    const seq = computeFailureSequence(failElapsedS, reducedMotion)

    // 1. Pooled fragment burst
    if (fragMeshRef.current) {
      const activeFrag = seq.fragmentT > 0 && seq.fragmentT < 1 && !reducedMotion
      for (let i = 0; i < FRAGMENT_COUNT; i++) {
        if (!activeFrag) {
          tempObj.position.set(0, -999, 0)
          tempObj.scale.setScalar(0)
        } else {
          const ft = seq.fragmentT
          const gx = FRAGMENT_DIRS[i * 3] * ft
          const gy = FRAGMENT_DIRS[i * 3 + 1] * ft - 1.6 * ft * ft
          const gz = FRAGMENT_DIRS[i * 3 + 2] * ft
          tempObj.position.set(failedPos[0] + gx, failedPos[1] + gy, failedPos[2] + gz)
          tempObj.rotation.set(ft * 6 + i, ft * 4, 0)
          tempObj.scale.setScalar(Math.max(0.01, 1 - ft))
        }
        tempObj.updateMatrix()
        fragMeshRef.current.setMatrixAt(i, tempObj.matrix)
      }
      fragMeshRef.current.instanceMatrix.needsUpdate = true
    }

    // 2. Red ripple along affected conduits
    if (rippleMeshRef.current) {
      const activeRipple = seq.rippleT > 0 && seq.rippleT < 1 && !seq.recovered
      for (let i = 0; i < MAX_RIPPLES; i++) {
        if (!activeRipple || i >= curves.length) {
          tempObj.position.set(0, -999, 0)
          tempObj.scale.setScalar(0)
        } else {
          curves[i].getPoint(seq.rippleT, tempVecA)
          tempObj.position.copy(tempVecA)
          const pulse = 1.0 + 0.5 * Math.sin(seq.rippleT * Math.PI)
          tempObj.scale.setScalar(pulse)
        }
        tempObj.updateMatrix()
        rippleMeshRef.current.setMatrixAt(i, tempObj.matrix)
      }
      rippleMeshRef.current.instanceMatrix.needsUpdate = true
    }

    // 3. Backup / redundant node ring pulse
    if (backupRingRef.current && backupRingMatRef.current) {
      if (backupPos && seq.backupPulseT > 0 && seq.backupPulseT < 1) {
        backupRingRef.current.visible = true
        const scale = 0.8 + seq.backupPulseT * 1.9
        backupRingRef.current.scale.set(scale, scale, 1)
        backupRingMatRef.current.opacity = 0.9 * (1 - seq.backupPulseT)
      } else {
        backupRingRef.current.visible = false
      }
    }
  })

  return (
    <group>
      <instancedMesh ref={fragMeshRef} args={[undefined, undefined, FRAGMENT_COUNT]}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshBasicMaterial color="#FF6B7A" transparent opacity={0.92} />
      </instancedMesh>

      <instancedMesh ref={rippleMeshRef} args={[undefined, undefined, MAX_RIPPLES]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshBasicMaterial color="#D9415D" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>

      {backupPos && (
        <mesh ref={backupRingRef} position={[backupPos[0], -0.75, backupPos[2]]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.62, 0.82, 32]} />
          <meshBasicMaterial ref={backupRingMatRef} color="#10B981" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}

export function AmbientDustParticles({
  center,
  reducedMotion,
}: {
  center: [number, number, number]
  reducedMotion: boolean
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)

  useFrame((state) => {
    if (!meshRef.current) return
    const t = reducedMotion ? 0 : state.clock.getElapsedTime()
    for (let i = 0; i < DUST_COUNT; i++) {
      const sx = DUST_SEEDS[i * 4]
      const sy = DUST_SEEDS[i * 4 + 1]
      const sz = DUST_SEEDS[i * 4 + 2]
      const spd = DUST_SEEDS[i * 4 + 3]
      const driftY = ((sy + t * spd * 0.25 + 1.0) % 6.0) - 0.8
      tempObj.position.set(
        center[0] + sx + Math.sin(t * 0.3 + i) * 0.25,
        driftY,
        center[2] + sz + Math.cos(t * 0.25 + i) * 0.25
      )
      tempObj.scale.setScalar(0.75 + 0.35 * Math.sin(t * 1.4 + i))
      tempObj.updateMatrix()
      meshRef.current.setMatrixAt(i, tempObj.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, DUST_COUNT]}>
      <octahedronGeometry args={[0.04, 0]} />
      <meshBasicMaterial color="#7FE0EA" transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  )
}

const ACTION_RING_INTENSITY: Record<ChapterAction, number> = {
  arrives: 0.72,
  checks: 0.65,
  pays: 0.85,
  stores: 0.58,
  delivers: 0.78,
  notifies: 0.82,
  approves: 0.68,
  fails: 0.92,
  recovers: 0.76,
}

export function ActorGroundRing({
  pos,
  color,
  action,
  isActive,
  reducedMotion,
}: {
  pos: [number, number, number]
  color: string
  action: ChapterAction
  isActive: boolean
  reducedMotion: boolean
}) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null)
  const baseIntensity = ACTION_RING_INTENSITY[action] ?? 0.5

  useFrame((state) => {
    if (!matRef.current) return
    const pulse = reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(state.clock.getElapsedTime() * 2.8)
    matRef.current.opacity = (isActive ? baseIntensity : baseIntensity * 0.35) * pulse
  })

  return (
    <mesh position={[pos[0], -0.78, pos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.52, 0.68, 28]} />
      <meshBasicMaterial
        ref={matRef}
        color={color}
        transparent
        opacity={isActive ? baseIntensity : baseIntensity * 0.35}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

export function ConduitWalkersInstanced({
  conduits,
  color,
  reducedMotion,
}: {
  conduits: AffectedConduit[]
  color: string
  reducedMotion: boolean
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)

  const curves = useMemo(() => {
    return conduits.slice(0, MAX_WALKERS).map((c) => {
      const p1 = new THREE.Vector3(...c.fromPos)
      const p2 = new THREE.Vector3(...c.toPos)
      const cp = computeConduitControlPoint(c.fromPos, c.toPos, c.lift)
      return new THREE.QuadraticBezierCurve3(p1, new THREE.Vector3(...cp), p2)
    })
  }, [conduits])

  useFrame((state) => {
    if (!meshRef.current) return
    const elapsed = reducedMotion ? 0.35 : state.clock.getElapsedTime()
    for (let i = 0; i < MAX_WALKERS; i++) {
      if (i >= curves.length) {
        tempObj.position.set(0, -999, 0)
        tempObj.scale.setScalar(0)
      } else {
        const t = reducedMotion ? 0.5 : (elapsed * 0.28 + i * 0.33) % 1.0
        curves[i].getPoint(t, tempVecA)
        curves[i].getTangent(t, tempVecB)
        tempObj.position.set(tempVecA.x, tempVecA.y + 0.12, tempVecA.z)
        tempObj.rotation.set(0, Math.atan2(tempVecB.x, tempVecB.z), 0)
        tempObj.scale.setScalar(1)
        tempColor.set(color)
        meshRef.current.setColorAt(i, tempColor)
      }
      tempObj.updateMatrix()
      meshRef.current.setMatrixAt(i, tempObj.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true
    }
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_WALKERS]}>
      <boxGeometry args={[0.16, 0.2, 0.16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
    </instancedMesh>
  )
}
