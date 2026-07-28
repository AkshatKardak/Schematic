import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface Props {
  path: THREE.Vector3[]
  color?: string
  speed?: number
}

export default function FlowPacket({ path, color = '#A67C3D', speed = 0.4 }: Props) {
  const meshRef = useRef<THREE.Mesh>(null)
  const progressRef = useRef(0)

  const curve = new THREE.CatmullRomCurve3(path)

  useFrame((_, delta) => {
    progressRef.current = (progressRef.current + delta * speed) % 1
    const pos = curve.getPoint(progressRef.current)
    if (meshRef.current) {
      meshRef.current.position.copy(pos)
    }
  })

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.1, 8, 8]} />
      <meshBasicMaterial color={color} />
    </mesh>
  )
}
