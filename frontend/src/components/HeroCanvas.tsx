import { useRef, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'

const NODE_POSITIONS: [number, number, number][] = [
  [-3, 0, 0], [-1, 1, 0], [1, 1, 0], [3, 0, 0],
  [-2, -1.2, 0], [0, -1.5, 0], [2, -1.2, 0],
]

const EDGES: [number, number][] = [
  [0,1],[1,2],[2,3],[0,4],[4,5],[5,6],[6,3],[1,5],[2,6]
]

function Node({ position, active }: { position: [number,number,number]; active: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.4
    }
  })
  return (
    <mesh ref={meshRef} position={position}>
      <boxGeometry args={[0.22, 0.22, 0.22]} />
      <meshBasicMaterial
        color={active ? '#A67C3D' : '#C9D6E3'}
        wireframe
      />
    </mesh>
  )
}

function Edge({ start, end, visible }: { start: [number,number,number]; end: [number,number,number]; visible: boolean }) {
  if (!visible) return null
  return (
    <Line
      points={[start, end]}
      color="#A67C3D"
      lineWidth={1.2}
      transparent
      opacity={0.7}
    />
  )
}

function Scene({ scrollProgress }: { scrollProgress: number }) {
  const activeNodes = Math.floor(scrollProgress * NODE_POSITIONS.length)
  const activeEdges = Math.floor(scrollProgress * EDGES.length)
  return (
    <>
      <ambientLight intensity={0.3} />
      {NODE_POSITIONS.map((pos, i) => (
        <Node key={i} position={pos} active={i < activeNodes} />
      ))}
      {EDGES.map(([a, b], i) => (
        <Edge
          key={i}
          start={NODE_POSITIONS[a]}
          end={NODE_POSITIONS[b]}
          visible={i < activeEdges}
        />
      ))}
    </>
  )
}

export default function HeroCanvas({ scrollProgress }: { scrollProgress: number }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 7], fov: 50 }}
      style={{ background: 'transparent' }}
      gl={{ alpha: true, antialias: true }}
    >
      <Scene scrollProgress={scrollProgress} />
    </Canvas>
  )
}
