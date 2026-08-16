import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useReducedMotion from '../../hooks/useReducedMotion'

interface FlowPacketProps {
  path: THREE.Vector3[]
  progress: number
  color?: string
  size?: number
  className?: string
}

const UP_VECTOR = new THREE.Vector3(0, 1, 0)

export const FlowPacket: React.FC<FlowPacketProps> = React.memo(({ path, progress, color = '#A67C3D', size = 0.18 }) => {
  const meshRef = useRef<THREE.Mesh>(null)
  const reducedMotion = useReducedMotion()

  const curve = useMemo(() => {
    if (!path || path.length < 2) return null
    return new THREE.CatmullRomCurve3(path)
  }, [path])

  useFrame((state) => {
    if (!meshRef.current || !curve) return
    const t = Math.max(0, Math.min(1, progress))
    const point = curve.getPoint(t)
    const tangent = curve.getTangent(t)
    meshRef.current.position.copy(point)
    meshRef.current.quaternion.setFromUnitVectors(UP_VECTOR, tangent)

    if (!reducedMotion) {
      const pulse = Math.sin(state.clock.getElapsedTime() * 4) * 0.15 + 1
      meshRef.current.scale.set(pulse, pulse, pulse)
    }
  })

  if (!curve) return null

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[size, 16, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
      <pointLight color={color} intensity={2} distance={3} />
    </mesh>
  )
})