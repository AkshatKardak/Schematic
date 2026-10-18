import { useRef, useMemo, useEffect, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { clampFrameDelta, getPreferredDevicePixelRatio } from '../../lib/motion'

export type PostLoginStage = 'CONVERGE' | 'ASSEMBLE' | 'SCAN' | 'WARP' | 'HANDOFF'

interface PostLoginSceneProps {
  stage: PostLoginStage
  progressRef: React.MutableRefObject<number>
  warpIntensityRef: React.MutableRefObject<number>
  onContextLost?: () => void
}

// Design tokens
const TOKENS = {
  ink: new THREE.Color('#0E2238'),
  brass: new THREE.Color('#A67C3D'),
  signalCyan: new THREE.Color('#4CB8C4'),
  chalk: new THREE.Color('#C9D6E3'),
}

// ─── Camera Dolly Path ─────────────────────────────────────────
const CAM_KEYFRAMES: { pos: THREE.Vector3; tgt: THREE.Vector3 }[] = [
  { pos: new THREE.Vector3(0, 16, 42), tgt: new THREE.Vector3(0, 0, 0) },     // 0.0: Wide establishing
  { pos: new THREE.Vector3(10, 8, 26), tgt: new THREE.Vector3(0, 0, 0) },     // 0.3: Converge
  { pos: new THREE.Vector3(-6, 3, 14), tgt: new THREE.Vector3(0, 0, -2) },    // 0.6: Assemble / Scan
  { pos: new THREE.Vector3(0, 1, 6), tgt: new THREE.Vector3(0, 0, -20) },     // 0.85: Warp Prep
  { pos: new THREE.Vector3(0, 0, -50), tgt: new THREE.Vector3(0, 0, -120) },  // 1.0: Hyperspace push-through
]

const camPosCurve = new THREE.CatmullRomCurve3(
  CAM_KEYFRAMES.map((k) => k.pos),
  false,
  'catmullrom',
  0.5
)
const camTgtCurve = new THREE.CatmullRomCurve3(
  CAM_KEYFRAMES.map((k) => k.tgt),
  false,
  'catmullrom',
  0.5
)

function CameraRig({
  progressRef,
  warpIntensityRef,
}: {
  progressRef: React.MutableRefObject<number>
  warpIntensityRef: React.MutableRefObject<number>
}) {
  const { camera } = useThree()
  const currentPos = useRef(new THREE.Vector3(0, 16, 42))
  const currentTgt = useRef(new THREE.Vector3(0, 0, 0))

  useFrame((_, rawDelta) => {
    const delta = clampFrameDelta(rawDelta)
    const t = Math.max(0, Math.min(1, progressRef.current))

    const targetPos = camPosCurve.getPoint(t)
    const targetTgt = camTgtCurve.getPoint(t)

    // Smooth camera tracking
    const alpha = Math.min(1, delta * 6)
    currentPos.current.lerp(targetPos, alpha)
    currentTgt.current.lerp(targetTgt, alpha)

    camera.position.copy(currentPos.current)

    // Slight camera roll and FOV warp at high warp intensity
    const warp = warpIntensityRef.current
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 45 + warp * 25
      camera.updateProjectionMatrix()
    }

    camera.lookAt(currentTgt.current)
  })

  return null
}

// ─── Instanced Convergence & Topology Particles ────────────────
function InstancedConvergenceField({
  progressRef,
  warpIntensityRef,
}: {
  progressRef: React.MutableRefObject<number>
  warpIntensityRef: React.MutableRefObject<number>
}) {
  const count = 260
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  // Generate particle initial cloud and target topology coordinates
  const particles = useMemo(() => {
    const list = []
    const nodeTargets: [number, number, number][] = [
      [0, 2, 0],
      [-8, 3, -6],
      [8, 1, -8],
      [-5, -2, -14],
      [6, 4, -18],
      [0, 0, -24],
    ]

    for (let i = 0; i < count; i++) {
      // 1. Initial outer spherical cloud
      const u = Math.random()
      const v = Math.random()
      const theta = u * 2.0 * Math.PI
      const phi = Math.acos(2.0 * v - 1.0)
      const r = 25 + Math.random() * 30
      const startX = r * Math.sin(phi) * Math.cos(theta)
      const startY = (r * Math.sin(phi) * Math.sin(theta)) * 0.6
      const startZ = r * Math.cos(phi)

      // 2. Converged middle position
      const midR = 6 + Math.random() * 8
      const midTheta = theta + Math.PI * 0.5
      const midX = midR * Math.cos(midTheta)
      const midY = (Math.random() - 0.5) * 6
      const midZ = midR * Math.sin(midTheta)

      // 3. Topology target anchor
      const targetAnchor = nodeTargets[i % nodeTargets.length]
      const spread = 2.2
      const endX = targetAnchor[0] + (Math.random() - 0.5) * spread
      const endY = targetAnchor[1] + (Math.random() - 0.5) * spread
      const endZ = targetAnchor[2] + (Math.random() - 0.5) * spread

      // Color assignment: Token colours only
      const color =
        i % 4 === 0
          ? TOKENS.brass
          : i % 4 === 1
          ? TOKENS.signalCyan
          : i % 4 === 2
          ? TOKENS.chalk
          : TOKENS.brass

      list.push({
        startX,
        startY,
        startZ,
        midX,
        midY,
        midZ,
        endX,
        endY,
        endZ,
        color,
        speed: 0.8 + Math.random() * 0.6,
        size: 0.12 + Math.random() * 0.14,
      })
    }
    return list
  }, [count])

  // Set instance colors on mount
  useEffect(() => {
    if (!meshRef.current) return
    particles.forEach((p, i) => {
      meshRef.current!.setColorAt(i, p.color)
    })
    meshRef.current.instanceColor!.needsUpdate = true
  }, [particles])

  useFrame((state, rawDelta) => {
    if (!meshRef.current) return
    const delta = clampFrameDelta(rawDelta)
    const t = Math.max(0, Math.min(1, progressRef.current))
    const warp = warpIntensityRef.current
    const time = state.clock.getElapsedTime()

    for (let i = 0; i < count; i++) {
      const p = particles[i]

      let currentX = p.startX
      let currentY = p.startY
      let currentZ = p.startZ

      if (t < 0.25) {
        // CONVERGE stage: Interpolate from start cloud to mid vortex
        const localT = t / 0.25
        const ease = localT * localT * (3 - 2 * localT)
        currentX = p.startX + (p.midX - p.startX) * ease
        currentY = p.startY + (p.midY - p.startY) * ease
        currentZ = p.startZ + (p.midZ - p.startZ) * ease
      } else if (t < 0.55) {
        // ASSEMBLE stage: Form topology mesh
        const localT = (t - 0.25) / 0.3
        const ease = localT * localT * (3 - 2 * localT)
        currentX = p.midX + (p.endX - p.midX) * ease
        currentY = p.midY + (p.endY - p.midY) * ease
        currentZ = p.midZ + (p.endZ - p.midZ) * ease
      } else {
        // SCAN & WARP stage: Idle topology orbit + hyperspace streak
        const orbitOffset = Math.sin(time * p.speed + i) * 0.3
        currentX = p.endX + orbitOffset
        currentY = p.endY + Math.cos(time * p.speed + i) * 0.3
        currentZ = p.endZ
      }

      // In WARP stage: particles streak along z towards and behind camera
      if (warp > 0.05) {
        const streakDist = warp * 120 * p.speed
        currentZ += streakDist
        // Loop back if passed camera
        if (currentZ > 45) {
          currentZ = -60 + ((currentZ - 45) % 80)
        }
      }

      dummy.position.set(currentX, currentY, currentZ)

      // Scale z to create optical hyperspace streaks during warp
      const zScale = warp > 0.1 ? 1 + warp * 14 * p.speed : 1
      dummy.scale.set(p.size, p.size, p.size * zScale)
      dummy.rotation.set(0, 0, time * 0.2 * p.speed)
      dummy.updateMatrix()

      meshRef.current.setMatrixAt(i, dummy.matrix)
    }

    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

// ─── Topology Core Anchors & Laser Scanner ─────────────────────
function TopologyAnchors({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)

  const nodes = useMemo(
    () => [
      { pos: [0, 2, 0] as [number, number, number], color: TOKENS.signalCyan, size: 1.2 },
      { pos: [-8, 3, -6] as [number, number, number], color: TOKENS.brass, size: 0.9 },
      { pos: [8, 1, -8] as [number, number, number], color: TOKENS.signalCyan, size: 0.9 },
      { pos: [-5, -2, -14] as [number, number, number], color: TOKENS.chalk, size: 0.8 },
      { pos: [6, 4, -18] as [number, number, number], color: TOKENS.brass, size: 1.0 },
      { pos: [0, 0, -24] as [number, number, number], color: TOKENS.signalCyan, size: 1.4 },
    ],
    []
  )

  useFrame((state) => {
    if (!groupRef.current) return
    const t = progressRef.current
    // Nodes fade and scale up during assemble (> 0.25)
    const scale = t < 0.25 ? 0.001 : Math.min(1, (t - 0.25) / 0.3)
    groupRef.current.scale.setScalar(scale)
    groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.04
  })

  return (
    <group ref={groupRef}>
      {nodes.map((n, i) => (
        <group key={i} position={n.pos}>
          {/* Core sphere */}
          <mesh>
            <sphereGeometry args={[n.size * 0.6, 16, 16]} />
            <meshStandardMaterial
              color={n.color}
              emissive={n.color}
              emissiveIntensity={1.4}
              roughness={0.2}
              metalness={0.8}
            />
          </mesh>
          {/* Wireframe orbital shell */}
          <mesh>
            <octahedronGeometry args={[n.size * 0.9, 0]} />
            <meshBasicMaterial color={n.color} wireframe transparent opacity={0.6} />
          </mesh>
          <pointLight color={n.color} intensity={1.2} distance={10} />
        </group>
      ))}
    </group>
  )
}

// ─── Main Scene Export ─────────────────────────────────────────
export default function PostLoginScene({
  stage,
  progressRef,
  warpIntensityRef,
  onContextLost,
}: PostLoginSceneProps) {
  const [isTabVisible, setIsTabVisible] = useState(true)

  // Pause render loop when tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(!document.hidden)
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  return (
    <div className="absolute inset-0 pointer-events-none">
      <Canvas
        camera={{ position: [0, 16, 42], fov: 45 }}
        dpr={[1, getPreferredDevicePixelRatio(1.5)]}
        frameloop={isTabVisible ? 'always' : 'never'}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
            onContextLost?.()
          })
        }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 20, 15]} intensity={0.8} color="#C9D6E3" />

        <CameraRig
          progressRef={progressRef}
          warpIntensityRef={warpIntensityRef}
        />
        <InstancedConvergenceField
          progressRef={progressRef}
          warpIntensityRef={warpIntensityRef}
        />
        <TopologyAnchors progressRef={progressRef} />
      </Canvas>
    </div>
  )
}
