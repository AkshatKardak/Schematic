/**
 * FlowPacket — a small brass-coloured faceted solid that travels
 * along a CatmullRom path defined by an array of Vector3 waypoints.
 *
 * Used everywhere:
 *   - Landing SchematicEngine hero assembly
 *   - Scene Builder live preview
 *   - Viewer scroll-driven playback
 *   - Presentation Mode click-through
 *
 * Props
 *   path        — ordered waypoints the packet follows
 *   progress    — 0..1  (scroll-driven or clock-driven)
 *   visible     — show / hide without unmounting
 *   pulse       — if true, emits a faint amber halo when stationary
 */

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export interface FlowPacketProps {
  path: THREE.Vector3[]
  progress: number          // 0 = start, 1 = end
  visible?: boolean
  pulse?: boolean
  scale?: number
}

// Brass material — shared across all instances via module-level constant
const BRASS_COLOR  = new THREE.Color('#B08D57')
const AMBER_GLOW   = new THREE.Color('#E8A855')

export default function FlowPacket({
  path,
  progress,
  visible = true,
  pulse   = false,
  scale   = 1,
}: FlowPacketProps) {
  const meshRef  = useRef<THREE.Mesh>(null!)
  const lightRef = useRef<THREE.PointLight>(null!)

  // Build a CatmullRom spline from the waypoints
  const curve = useMemo(() => {
    if (path.length < 2) return null
    return new THREE.CatmullRomCurve3(path, false, 'catmullrom', 0.5)
  }, [path])

  useFrame(({ clock }) => {
    if (!curve || !meshRef.current) return

    // Position along the curve
    const t = Math.max(0, Math.min(1, progress))
    const pos = curve.getPointAt(t)
    meshRef.current.position.copy(pos)

    // Align rotation to travel direction
    if (t < 0.9999) {
      const ahead = curve.getPointAt(Math.min(t + 0.01, 1))
      meshRef.current.lookAt(ahead)
    }

    // Gentle spin around travel axis — gives the faceted geometry life
    meshRef.current.rotation.z += 0.018

    // Pulse glow
    if (pulse && lightRef.current) {
      const breathe = 0.6 + 0.4 * Math.sin(clock.elapsedTime * 2.4)
      lightRef.current.intensity = breathe * 1.2
    }
  })

  if (!curve) return null

  return (
    <group visible={visible}>
      {/* Faceted brass solid — octahedron approximates a 'cut gem' look */}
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

      {/* Subtle ambient halo — only rendered when pulse=true */}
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
