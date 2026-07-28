// HeroCanvas — Sazabi-inspired spatial experience
//
// AR/VR feel achieved through two input channels:
//   1. Desktop  : mouse position drives camera X/Y tilt (parallax)
//   2. Mobile   : DeviceOrientation API (gyroscope) drives camera tilt
//
// The effect makes the 3D node graph feel like a real object in space
// that you\'re looking at from slightly different angles as you move.
import { useRef, useEffect, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'

// ─── Node positions ───────────────────────────────────────────────────────────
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

const EDGES: [number, number][] = [
  [0,1],[1,2],[2,3],[2,4],[3,5],[4,5],[5,6],[5,7],[6,8],[7,8],[9,5],[9,6],
]

const BRASS = '#A67C3D'
const CYAN  = '#22D3EE'
const CHALK = '#C9D6E3'

type EdgeState = 'hidden' | 'drawing' | 'visible' | 'flash'

// ─── Shared mouse / gyro state (module-level so Scene can read it) ────────────
const pointer = { x: 0, y: 0 }   // normalised -1..1

// ─── WireNode ─────────────────────────────────────────────────────────────────
function WireNode({ pos, color }: { pos: [number,number,number]; color: string }) {
  const ref   = useRef<THREE.Mesh>(null)
  const speed = useRef(0.3 + Math.random() * 0.3)
  const axis  = useRef(
    new THREE.Vector3(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).normalize()
  )
  useFrame((_,dt) => {
    if (ref.current) ref.current.rotateOnAxis(axis.current, dt * speed.current)
  })
  return (
    <mesh ref={ref} position={pos}>
      <icosahedronGeometry args={[0.18, 0]} />
      <meshBasicMaterial color={color} wireframe />
    </mesh>
  )
}

// ─── AnimatedEdge ─────────────────────────────────────────────────────────────
function AnimatedEdge({ start, end, state }: {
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
        current: 1, duration: 0.5, ease: 'none',
        onUpdate: () => {
          const t = progress.current
          setPts([start, [
            start[0] + (end[0]-start[0]) * t,
            start[1] + (end[1]-start[1]) * t,
            start[2] + (end[2]-start[2]) * t,
          ]])
        },
      })
    }
  }, [state])

  if (state === 'hidden') return null
  return (
    <Line
      points={pts}
      color={state === 'flash' ? CYAN : BRASS}
      lineWidth={1.4}
      transparent
      opacity={0.85}
    />
  )
}

// ─── ParallaxCamera — the AR/VR-feel core ────────────────────────────────────
// Reads pointer.x / pointer.y (updated by mouse or gyro) and smoothly
// tilts the camera group, simulating spatial depth.
function ParallaxCamera({ assembled }: { assembled: boolean }) {
  const { camera } = useThree()
  // Lazy lerp targets
  const current = useRef({ x: 0, y: 0 })

  useFrame(() => {
    // Lerp factor: faster when not yet assembled (more floaty),
    // slower after (calmer idle)
    const lerpF = assembled ? 0.028 : 0.018

    current.current.x += (pointer.x - current.current.x) * lerpF
    current.current.y += (pointer.y - current.current.y) * lerpF

    // Max tilt angle: ~12° horizontal, ~8° vertical
    const maxX = THREE.MathUtils.degToRad(12)
    const maxY = THREE.MathUtils.degToRad(8)

    camera.rotation.y = current.current.x * maxX
    camera.rotation.x = current.current.y * maxY
  })

  return null
}

// ─── IdleRotation (slow Y spin after assembly) ────────────────────────────────
function IdleGroup({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_,dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.04
  })
  return <group ref={ref}>{children}</group>
}

// ─── Scene ────────────────────────────────────────────────────────────────────
function Scene({ assembled, reducedMotion }: { assembled: boolean; reducedMotion: boolean }) {
  const [nodePositions, setNodePositions] = useState<[number,number,number][]>(
    reducedMotion ? ASSEMBLED : SCATTERED
  )
  const [edgeStates,   setEdgeStates]   = useState<EdgeState[]>(
    () => EDGES.map(() => reducedMotion ? 'visible' : 'hidden')
  )
  const [nodeColors,   setNodeColors]   = useState<string[]>(
    () => Array(ASSEMBLED.length).fill(CHALK)
  )
  const didAssemble = useRef(false)

  useEffect(() => {
    if (!assembled || didAssemble.current) return
    didAssemble.current = true

    const proxies = SCATTERED.map(s => ({ x: s[0], y: s[1], z: s[2] }))
    ASSEMBLED.forEach((target, i) => {
      gsap.to(proxies[i], {
        x: target[0], y: target[1], z: target[2],
        duration: 1.0, delay: i * 0.06, ease: 'power2.out',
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

    EDGES.forEach((_, idx) => {
      const delay   = 0.7 + idx * 0.18
      const isLast  = idx === EDGES.length - 1
      setTimeout(() => {
        setEdgeStates(prev => { const n=[...prev] as EdgeState[]; n[idx]='drawing'; return n })
        setTimeout(() => {
          setEdgeStates(prev => { const n=[...prev] as EdgeState[]; n[idx]=isLast?'flash':'visible'; return n })
          if (isLast) {
            setTimeout(() => {
              setEdgeStates(prev => { const n=[...prev] as EdgeState[]; n[idx]='visible'; return n })
            }, 220)
          }
        }, 520)
      }, delay * 1000)
    })
  }, [assembled])

  const nodes = nodePositions.map((pos, i) => (
    <WireNode key={i} pos={pos} color={nodeColors[i]} />
  ))
  const edges = EDGES.map(([a,b], i) => (
    <AnimatedEdge key={i} start={nodePositions[a]} end={nodePositions[b]} state={edgeStates[i]} />
  ))

  return (
    <>
      <ParallaxCamera assembled={assembled} />
      <ambientLight intensity={0.4} />
      {assembled || reducedMotion
        ? <IdleGroup>{nodes}{edges}</IdleGroup>
        : <>{nodes}{edges}</>
      }
    </>
  )
}

// ─── HeroCanvas — attaches input listeners ────────────────────────────────────
export default function HeroCanvas({
  assembled,
  reducedMotion,
}: {
  assembled: boolean
  reducedMotion: boolean
}) {
  // ── Mouse parallax
  useEffect(() => {
    if (reducedMotion) return
    const onMove = (e: MouseEvent) => {
      // Map window coords to -1..1
      pointer.x =  (e.clientX / window.innerWidth  - 0.5) * 2
      pointer.y = -(e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [reducedMotion])

  // ── Gyroscope parallax (mobile AR/VR feel)
  useEffect(() => {
    if (reducedMotion) return

    let granted = false

    const handleOrientation = (e: DeviceOrientationEvent) => {
      // gamma = left/right tilt (-90..90)
      // beta  = front/back tilt (-180..180), we clamp to -45..45
      const gamma = e.gamma ?? 0   // left/right
      const beta  = e.beta  ?? 0   // front/back

      // Normalise to -1..1 with gentle range
      pointer.x =  Math.max(-1, Math.min(1, gamma / 30))
      pointer.y = -Math.max(-1, Math.min(1, (beta - 45) / 30))
    }

    // iOS 13+ requires explicit permission
    const requestPermission = async () => {
      const DO = DeviceOrientationEvent as DeviceOrientationEvent & {
        requestPermission?: () => Promise<string>
      }
      if (typeof DO.requestPermission === 'function') {
        try {
          const result = await DO.requestPermission()
          if (result === 'granted') {
            granted = true
            window.addEventListener('deviceorientation', handleOrientation, { passive: true })
          }
        } catch (_) {}
      } else {
        // Android / non-restricted iOS
        granted = true
        window.addEventListener('deviceorientation', handleOrientation, { passive: true })
      }
    }

    // Trigger on first touch (iOS requires user gesture)
    const onFirstTouch = () => {
      if (!granted) requestPermission()
      window.removeEventListener('touchstart', onFirstTouch)
    }
    window.addEventListener('touchstart', onFirstTouch, { passive: true })

    return () => {
      window.removeEventListener('touchstart', onFirstTouch)
      window.removeEventListener('deviceorientation', handleOrientation)
    }
  }, [reducedMotion])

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
