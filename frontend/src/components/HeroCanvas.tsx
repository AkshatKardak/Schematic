import { useRef, useEffect, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'

// ─── Node positions: scattered across full viewport in 3D space with real z-depth ───
const SCATTERED: [number, number, number][] = [
  [-5.5,  2.8, -3.0],
  [-3.2, -2.4, -1.5],
  [-6.0, -0.5,  1.0],
  [ 0.0,  3.2, -2.0],
  [ 2.5,  1.0,  1.5],
  [ 5.8,  2.2, -1.0],
  [ 4.0, -2.8,  0.5],
  [ 0.5, -3.0,  2.0],
  [-1.5,  0.0,  2.5],
  [ 6.5, -0.5, -2.0],
]

// ─── Assembled positions: left-to-right pipeline / converging network ───
const ASSEMBLED: [number, number, number][] = [
  [-6.0,  0.0,  0.0],
  [-4.0,  1.2,  0.5],
  [-2.0,  0.0,  0.0],
  [ 0.0,  1.2, -0.5],
  [ 0.0, -1.2,  0.5],
  [ 2.0,  0.0,  0.0],
  [ 4.0,  1.2, -0.5],
  [ 4.0, -1.2,  0.5],
  [ 6.0,  0.0,  0.0],
  [ 3.0,  0.0,  0.0],
]

// ─── Edges to draw between assembled nodes ───
const EDGES: [number, number][] = [
  [0,1],[1,2],[2,3],[2,4],[3,5],[4,5],[5,6],[5,7],[6,8],[7,8],[9,5],[9,6],
]

const BRASS  = '#A67C3D'
const CYAN   = '#22D3EE'
const CHALK  = '#C9D6E3'

type EdgeState = 'hidden' | 'drawing' | 'visible' | 'flash'

interface SceneProps {
  assembled: boolean
  reducedMotion: boolean
}

function WireNode({ pos, color }: { pos: [number,number,number]; color: string }) {
  const ref = useRef<THREE.Mesh>(null)
  const speed = useRef(0.3 + Math.random() * 0.3)
  const axis  = useRef(new THREE.Vector3(
    Math.random() - 0.5,
    Math.random() - 0.5,
    Math.random() - 0.5,
  ).normalize())
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotateOnAxis(axis.current, dt * speed.current)
  })
  return (
    <mesh ref={ref} position={pos}>
      <icosahedronGeometry args={[0.18, 0]} />
      <meshBasicMaterial color={color} wireframe />
    </mesh>
  )
}

function AnimatedEdge({
  start, end, state,
}: {
  start: [number,number,number]
  end:   [number,number,number]
  state: EdgeState
}) {
  const progress = useRef(state === 'hidden' ? 0 : 1)
  const [pts, setPts] = useState<[[number,number,number],[number,number,number]]>(
    [start, start]
  )

  useEffect(() => {
    if (state === 'hidden') { progress.current = 0; setPts([start, start]); return }
    if (state === 'visible' || state === 'flash') { setPts([start, end]); return }
    if (state === 'drawing') {
      gsap.to(progress, {
        current: 1,
        duration: 0.5,
        ease: 'none',
        onUpdate: () => {
          const t = progress.current
          const mid: [number,number,number] = [
            start[0] + (end[0] - start[0]) * t,
            start[1] + (end[1] - start[1]) * t,
            start[2] + (end[2] - start[2]) * t,
          ]
          setPts([start, mid])
        },
      })
    }
  }, [state])

  if (state === 'hidden') return null
  const color = state === 'flash' ? CYAN : BRASS
  return (
    <Line
      points={pts}
      color={color}
      lineWidth={1.4}
      transparent
      opacity={0.85}
    />
  )
}

function IdleGroup({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.06
  })
  return <group ref={ref}>{children}</group>
}

function Scene({ assembled, reducedMotion }: SceneProps) {
  const [nodePositions, setNodePositions] = useState<[number,number,number][]>(
    reducedMotion ? ASSEMBLED : SCATTERED
  )
  const [edgeStates, setEdgeStates] = useState<EdgeState[]>(
    () => EDGES.map(() => (reducedMotion ? 'visible' : 'hidden'))
  )
  const [nodeColors, setNodeColors] = useState<string[]>(
    () => Array(ASSEMBLED.length).fill(CHALK)
  )
  const didAssemble = useRef(false)

  useEffect(() => {
    if (!assembled || didAssemble.current) return
    didAssemble.current = true

    // Tween node positions from scattered → assembled
    const proxies = SCATTERED.map((s, i) => ({
      x: s[0], y: s[1], z: s[2],
    }))

    ASSEMBLED.forEach((target, i) => {
      gsap.to(proxies[i], {
        x: target[0], y: target[1], z: target[2],
        duration: 1.0,
        delay: i * 0.06,
        ease: 'power2.out',
        onUpdate: () => {
          setNodePositions(prev => {
            const next = [...prev] as [number,number,number][]
            next[i] = [proxies[i].x, proxies[i].y, proxies[i].z]
            return next
          })
        },
        onComplete: () => {
          setNodeColors(prev => {
            const next = [...prev]; next[i] = BRASS; return next
          })
        },
      })
    })

    // Draw edges staggered after nodes start converging
    EDGES.forEach(([, ], idx) => {
      const delay = 0.7 + idx * 0.18
      const isLast = idx === EDGES.length - 1

      setTimeout(() => {
        setEdgeStates(prev => {
          const next = [...prev] as EdgeState[]; next[idx] = 'drawing'; return next
        })
        setTimeout(() => {
          setEdgeStates(prev => {
            const next = [...prev] as EdgeState[]
            next[idx] = isLast ? 'flash' : 'visible'
            return next
          })
          if (isLast) {
            setTimeout(() => {
              setEdgeStates(prev => {
                const next = [...prev] as EdgeState[]; next[idx] = 'visible'; return next
              })
            }, 220)
          }
        }, 520)
      }, delay * 1000)
    })
  }, [assembled])

  const content = (
    <>
      <ambientLight intensity={0.4} />
      {nodePositions.map((pos, i) => (
        <WireNode key={i} pos={pos} color={nodeColors[i]} />
      ))}
      {EDGES.map(([a, b], i) => (
        <AnimatedEdge
          key={i}
          start={nodePositions[a]}
          end={nodePositions[b]}
          state={edgeStates[i]}
        />
      ))}
    </>
  )

  // Once assembled, wrap in slow idle rotation group
  if (assembled || reducedMotion) {
    return <IdleGroup>{content}</IdleGroup>
  }
  return <>{content}</>
}

export default function HeroCanvas({ assembled, reducedMotion }: { assembled: boolean; reducedMotion: boolean }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 60 }}
      style={{ background: 'transparent' }}
      gl={{ alpha: true, antialias: true }}
      dpr={[1, 1.5]}
    >
      <Scene assembled={assembled} reducedMotion={reducedMotion} />
    </Canvas>
  )
}
