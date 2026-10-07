/**
 * FlowPacket — a small brass-coloured faceted solid that travels
 * along a CatmullRom path defined by an array of Vector3 waypoints.
 * Adheres to literal motion specs: constant speed, clampFrameDelta,
 * frame-rate independent looping, idle rotation at 0.06 rad/s.
 */

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta } from '../lib/motion'

export interface FlowPacketProps {
  path: THREE.Vector3[]
  progress?: number // 0 = start, 1 = end
  speed?: number // constant speed for looping
  loop?: boolean
  visible?: boolean
  pulse?: boolean
  scale?: number
}

// Brass material — shared across all instances via module-level constant
const BRASS_COLOR = new THREE.Color('#B08D57')
const AMBER_GLOW = new THREE.Color('#E8A855')
const VEC_POS = new THREE.Vector3()
const VEC_AHEAD = new THREE.Vector3()

export function FlowPacket({
  path,
  progress,
  speed = 0.25,
  loop = false,
  visible = true,
  pulse = false,
  scale = 1,
}: FlowPacketProps) {
  const meshRef = useRef<THREE.Mesh>(null!)
  const lightRef = useRef<THREE.PointLight>(null!)
  const loopProgressRef = useRef(0)
  const reducedMotion = useReducedMotion()

  // Build a CatmullRom spline from the waypoints
  const curve = useMemo(() => {
    if (path.length < 2) return null
    return new THREE.CatmullRomCurve3(path, false, 'catmullrom', 0.5)
  }, [path])

  useFrame(({ clock }, rawDelta) => {
    if (!curve || !meshRef.current) return
    const delta = clampFrameDelta(rawDelta)

    if (loop && !reducedMotion) {
      // Traveling at constant speed, looping with clamped delta (frame-rate independent)
      loopProgressRef.current = (loopProgressRef.current + delta * speed) % 1
    }

    const effectiveProgress = loop ? loopProgressRef.current : (progress ?? 0)
    const t = Math.max(0, Math.min(1, effectiveProgress))

    curve.getPointAt(t, VEC_POS)
    meshRef.current.position.copy(VEC_POS)

    // Align rotation to travel direction
    if (t < 0.9999) {
      curve.getPointAt(Math.min(t + 0.01, 1), VEC_AHEAD)
      meshRef.current.lookAt(VEC_AHEAD)
    }

    if (!reducedMotion) {
      // Gentle spin around travel axis (0.06 rad/s)
      meshRef.current.rotation.z += delta * 0.06

      // Pulse glow
      if (pulse && lightRef.current) {
        const breathe = 0.6 + 0.4 * Math.sin(clock.elapsedTime * 2.4)
        lightRef.current.intensity = breathe * 1.2
      }
    }
  })

  if (!curve) return null

  return (
    <group visible={visible}>
      {/* Faceted brass solid */}
      <mesh ref={meshRef} scale={scale}>
        <octahedronGeometry args={[0.18, 1]} />
        <meshStandardMaterial
          color={BRASS_COLOR}
          roughness={0.25}
          metalness={0.85}
          emissive={BRASS_COLOR}
          emissiveIntensity={0.15}
        />
      </mesh>

      {/* Subtle ambient halo */}
      {pulse && (
        <pointLight
          ref={lightRef}
          color={AMBER_GLOW}
          intensity={0}
          distance={2.5}
          decay={2}
        />
      )}
    </group>
  )
}

export default FlowPacket
