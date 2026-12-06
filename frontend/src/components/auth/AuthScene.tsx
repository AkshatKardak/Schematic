import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { clampFrameDelta, getMotionSettings, getPreferredDevicePixelRatio } from '../../lib/motion'
import { detectPerformanceTier, TIER_CONFIGS } from '../../three/performanceTier'
import useReducedMotion from '../../hooks/useReducedMotion'
import type { AuthVariant } from './authCopy'

const DUST_COUNT = 300
const DUST_SEEDS = new Float32Array(DUST_COUNT * 4)
for (let i = 0; i < DUST_COUNT; i++) {
  DUST_SEEDS[i * 4] = (((i * 73) % 100) / 100 - 0.5) * 18
  DUST_SEEDS[i * 4 + 1] = (((i * 41) % 100) / 100 - 0.35) * 10
  DUST_SEEDS[i * 4 + 2] = -(((i * 97) % 100) / 100) * 14 + 2
  DUST_SEEDS[i * 4 + 3] = 0.3 + ((i * 19) % 10) * 0.06
}

const tempObj = new THREE.Object3D()
const tempVecA = new THREE.Vector3()
const tempVecB = new THREE.Vector3()

const CARD_ARC_POSITIONS: [number, number, number][] = [
  [-2.5, 0.5, -0.4],
  [-0.85, 1.05, 0.35],
  [0.9, 0.85, -0.2],
  [2.55, 0.25, 0.4],
]

const CARD_ROW_POSITIONS: [number, number, number][] = [
  [-2.4, 0.55, 0],
  [-0.8, 0.55, 0],
  [0.8, 0.55, 0],
  [2.4, 0.55, 0],
]

function AuthRig({
  variant,
  pointerRef,
  reducedMotion,
}: {
  variant: AuthVariant
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
  reducedMotion: boolean
}) {
  const worldGroupRef = useRef<THREE.Group>(null)
  const dustRef = useRef<THREE.InstancedMesh>(null)
  const cardRefs = useRef<(THREE.Mesh | null)[]>([])
  const pulseRef = useRef<THREE.InstancedMesh>(null)
  const seedRef = useRef<THREE.Mesh>(null)
  const ribbonRef = useRef<THREE.Mesh>(null)
  const playTriangleRef = useRef<THREE.Mesh>(null)

  const dampRef = useRef({ x: 0, y: 0 })

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.5, 0.5, -0.4),
        new THREE.Vector3(-0.85, 1.05, 0.35),
        new THREE.Vector3(0.9, 0.85, -0.2),
        new THREE.Vector3(2.55, 0.25, 0.4),
      ]),
    []
  )

  const ribbonGeo = useMemo(() => new THREE.TubeGeometry(curve, 48, 0.032, 8, false), [curve])

  useEffect(() => {
    return () => {
      ribbonGeo.dispose()
    }
  }, [ribbonGeo])

  useFrame((state, rawDelta) => {
    const delta = clampFrameDelta(rawDelta)
    const t = reducedMotion ? 0 : state.clock.getElapsedTime()

    // Pointer parallax via ref + damp (max 0.4 units)
    if (worldGroupRef.current) {
      const targetX = reducedMotion ? 0 : Math.max(-0.4, Math.min(0.4, pointerRef.current.x * 0.4))
      const targetY = reducedMotion ? 0 : Math.max(-0.4, Math.min(0.4, pointerRef.current.y * 0.28))
      const k = 1 - Math.exp(-5 * delta)
      dampRef.current.x += (targetX - dampRef.current.x) * k
      dampRef.current.y += (targetY - dampRef.current.y) * k
      worldGroupRef.current.position.set(dampRef.current.x, dampRef.current.y, 0)
    }

    // Shared 300 instanced dust particles
    if (dustRef.current) {
      for (let i = 0; i < DUST_COUNT; i++) {
        const sx = DUST_SEEDS[i * 4]
        const sy = DUST_SEEDS[i * 4 + 1]
        const sz = DUST_SEEDS[i * 4 + 2]
        const spd = DUST_SEEDS[i * 4 + 3]
        const driftZ = reducedMotion ? sz : ((sz + t * spd * 0.6 + 14) % 16) - 14
        tempObj.position.set(sx, sy + (reducedMotion ? 0 : Math.sin(t * 0.35 + i) * 0.14), driftZ)
        tempObj.scale.setScalar(0.75 + 0.35 * Math.sin(t + i))
        tempObj.updateMatrix()
        dustRef.current.setMatrixAt(i, tempObj.matrix)
      }
      dustRef.current.instanceMatrix.needsUpdate = true
    }

    if (variant === 'login') {
      // Every ~8s cards snap into a tidy row and drift back to arc
      const cycle = t % 8.0
      const rowBlend = reducedMotion
        ? 0
        : cycle >= 4.2 && cycle <= 6.2
        ? Math.sin(((cycle - 4.2) / 2.0) * Math.PI)
        : 0

      for (let i = 0; i < 4; i++) {
        const card = cardRefs.current[i]
        if (!card) continue
        const arc = CARD_ARC_POSITIONS[i]
        const row = CARD_ROW_POSITIONS[i]
        const bob = reducedMotion ? 0 : Math.sin(t * 1.1 + i * 0.9) * 0.12 * (1 - rowBlend)
        card.position.set(
          arc[0] + (row[0] - arc[0]) * rowBlend,
          arc[1] + (row[1] - arc[1]) * rowBlend + bob,
          arc[2] + (row[2] - arc[2]) * rowBlend
        )
        card.rotation.y = (reducedMotion ? 0.12 : Math.sin(t * 0.6 + i) * 0.16) * (1 - rowBlend)
        card.scale.setScalar(1)
      }

      // 3 travelling pulses along glowing ribbon
      if (pulseRef.current) {
        for (let p = 0; p < 3; p++) {
          const u = reducedMotion ? (p + 0.5) / 3 : (t * 0.22 + p / 3) % 1.0
          curve.getPointAt(u, tempVecA)
          tempObj.position.copy(tempVecA)
          tempObj.scale.setScalar(1)
          tempObj.updateMatrix()
          pulseRef.current.setMatrixAt(p, tempObj.matrix)
        }
        pulseRef.current.instanceMatrix.needsUpdate = true
      }
    } else {
      // Register variant: 10s loop -> seed sphere -> splits to 4 cards -> ribbon connects -> play triangle -> reset
      const loopT = reducedMotion ? 8.0 : t % 10.0

      // Seed sphere visible 0..2.2s
      if (seedRef.current) {
        const seedScale =
          loopT < 1.6 ? 0.5 + 0.5 * Math.sin((loopT / 1.6) * (Math.PI / 2)) : Math.max(0, 1 - (loopT - 1.6) / 0.6)
        seedRef.current.visible = !reducedMotion && seedScale > 0.02
        seedRef.current.scale.setScalar(Math.max(0.01, seedScale))
      }

      // 4 cards split outward 1.6..4.2s
      const splitT = reducedMotion ? 1 : Math.max(0, Math.min(1, (loopT - 1.6) / 2.2))
      const fadeOut = reducedMotion ? 1 : loopT > 9.1 ? Math.max(0, 1 - (loopT - 9.1) / 0.9) : 1
      for (let i = 0; i < 4; i++) {
        const card = cardRefs.current[i]
        if (!card) continue
        const target = CARD_ARC_POSITIONS[i]
        card.visible = splitT > 0.02 && fadeOut > 0.02
        card.position.set(
          target[0] * splitT,
          0.5 + (target[1] - 0.5) * splitT,
          target[2] * splitT
        )
        card.scale.setScalar(Math.max(0.01, splitT * fadeOut))
        card.rotation.y = reducedMotion ? 0.1 : Math.sin(t * 0.5 + i) * 0.14
      }

      // Ribbon appears 3.8..9.2s
      if (ribbonRef.current) {
        const ribbonVis = reducedMotion ? 1 : Math.max(0, Math.min(1, (loopT - 3.8) / 1.2)) * fadeOut
        ribbonRef.current.visible = ribbonVis > 0.02
        ribbonRef.current.scale.set(ribbonVis, 1, 1)
      }

      // Play triangle appears 6.2..9.2s at the end
      if (playTriangleRef.current) {
        const playScale = reducedMotion ? 1 : Math.max(0, Math.min(1, (loopT - 6.2) / 0.7)) * fadeOut
        playTriangleRef.current.visible = playScale > 0.02
        playTriangleRef.current.scale.setScalar(Math.max(0.01, playScale))
      }
    }
  })

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[8, 12, 8]} intensity={1.35} color="#F4F2EC" />
      <pointLight position={[-6, 4, 4]} intensity={1.1} color="#4CB8C4" />
      <pointLight position={[6, -2, 3]} intensity={0.9} color="#A67C3D" />
      <fog attach="fog" args={['#050C16', 7, 22]} />

      <gridHelper args={[32, 32, '#4CB8C4', '#14293F']} position={[0, -2.2, 0]} />

      <group ref={worldGroupRef}>
        {/* ~300 Instanced Dust Particles */}
        <instancedMesh ref={dustRef} args={[undefined, undefined, DUST_COUNT]}>
          <octahedronGeometry args={[0.032, 0]} />
          <meshBasicMaterial color="#C9D6E3" transparent opacity={0.42} />
        </instancedMesh>

        {/* 4 Floating Story Cards */}
        {[0, 1, 2, 3].map((idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              cardRefs.current[idx] = el
            }}
            position={CARD_ARC_POSITIONS[idx]}
          >
            <boxGeometry args={[0.92, 0.62, 0.1]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#A67C3D' : '#4CB8C4'}
              emissive={idx % 2 === 0 ? '#A67C3D' : '#4CB8C4'}
              emissiveIntensity={0.38}
              roughness={0.35}
              metalness={0.45}
            />
          </mesh>
        ))}

        {/* Glowing Catmull-Rom Ribbon */}
        <mesh ref={ribbonRef} geometry={ribbonGeo}>
          <meshStandardMaterial
            color="#4CB8C4"
            emissive="#4CB8C4"
            emissiveIntensity={0.9}
            transparent
            opacity={0.78}
          />
        </mesh>

        {/* Login Variant: 3 Travelling Pulses */}
        {variant === 'login' && (
          <instancedMesh ref={pulseRef} args={[undefined, undefined, 3]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshBasicMaterial color="#C99A52" />
          </instancedMesh>
        )}

        {/* Register Variant: Seed Sphere & Play Triangle */}
        {variant === 'register' && (
          <>
            <mesh ref={seedRef} position={[0, 0.5, 0]}>
              <sphereGeometry args={[0.42, 18, 18]} />
              <meshStandardMaterial color="#C99A52" emissive="#A67C3D" emissiveIntensity={1.25} />
            </mesh>
            <mesh ref={playTriangleRef} position={[3.35, 0.25, 0.4]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.28, 0.44, 3]} />
              <meshStandardMaterial color="#4CB8C4" emissive="#4CB8C4" emissiveIntensity={1.1} />
            </mesh>
          </>
        )}
      </group>
    </>
  )
}

export default function AuthScene({
  variant,
  pointerRef,
}: {
  variant: AuthVariant
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const motionSettings = useMemo(() => getMotionSettings(reducedMotion), [reducedMotion])
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(
    typeof document !== 'undefined' ? document.visibilityState !== 'hidden' : true
  )

  const tierConfig = useMemo(() => {
    const tier = detectPerformanceTier({ isMobile: false, reducedMotion })
    return TIER_CONFIGS[tier]
  }, [reducedMotion])

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting)
      },
      { threshold: 0.05 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const dprMax = Math.min(getPreferredDevicePixelRatio(), 1.5)
  const isReduced = !motionSettings.shouldAnimate
  const shouldAnimate = inView && tabVisible && !isReduced
  const frameloop = isReduced ? 'demand' : shouldAnimate ? 'always' : 'never'

  // Suppress unused import warning on tempVecB cleanly
  void tempVecB

  return (
    <div ref={containerRef} className="absolute inset-0" aria-hidden="true" role="presentation">
      <Canvas
        frameloop={frameloop}
        dpr={[1, dprMax]}
        camera={{ position: [0, 0.8, 7.2], fov: 44 }}
        gl={{ alpha: true, antialias: tierConfig.antialias, powerPreference: 'high-performance' }}
      >
        <AuthRig variant={variant} pointerRef={pointerRef} reducedMotion={isReduced} />
        {tierConfig.bloom && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={0.88} intensity={0.45} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  )
}
