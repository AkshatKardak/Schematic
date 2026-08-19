/**
 * IntroScene.tsx — Living System Graph Visual Stage
 * ──────────────────────────────────────────────────
 * Renders the 3D living architecture graph reflecting the 6 story steps:
 * 0: Input idea floating
 * 1: Semantic entity parsing
 * 2: Living graph topology assembled
 * 3: Low-stock alert flow & SPOF anomaly simulation (Red warning)
 * 4: Explainable recovery (Retry queue inserted, flow restored)
 * 5: Multi-perspective exploration workspace
 */

import { useRef, useMemo, useEffect, memo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import useReducedMotion from '../../hooks/useReducedMotion'
import { clampFrameDelta, getPreferredDevicePixelRatio } from '../../lib/motion'
import { useProjectStore } from '../../stores/projectStore'

interface IntroSceneProps {
  activeStep: number
  storyProgress: number
}

// ─── Color Palette ─────────────────────────────────────────────
const COLORS = {
  ink: new THREE.Color('#060E18'),
  grid: new THREE.Color('#0D2640'),
  wire: new THREE.Color('#1A4A6E'),
  wireActive: new THREE.Color('#4CB8C4'),
  wireWarning: new THREE.Color('#D9415D'),
  wireSuccess: new THREE.Color('#6E8B5C'),
  cyan: new THREE.Color('#4CB8C4'),
  gold: new THREE.Color('#A67C3D'),
  chalk: new THREE.Color('#C9D6E3'),
  red: new THREE.Color('#D9415D'),
  packet: new THREE.Color('#4ECBFF'),
}

// ─── 3D Node Positions mapped to Canonical System Model ────────
interface VisualNode {
  id: string
  label: string
  type: string
  pos: [number, number, number]
  color: THREE.Color
  size: number
  appearsInStep: number
}

const VISUAL_NODES: VisualNode[] = [
  { id: 'node-retailer', label: 'Store Operations Lead', type: 'user', pos: [-9, 3, 4], color: COLORS.gold, size: 1.4, appearsInStep: 0 },
  { id: 'node-dashboard', label: 'Inventory Dashboard', type: 'feature', pos: [-5, 2, 2], color: COLORS.chalk, size: 1.5, appearsInStep: 1 },
  { id: 'node-api-gw', label: 'API Gateway', type: 'api', pos: [0, 1.5, 0], color: COLORS.cyan, size: 1.8, appearsInStep: 1 },
  { id: 'node-stock-svc', label: 'Stock Service', type: 'service', pos: [5, 2.5, -4], color: COLORS.cyan, size: 1.6, appearsInStep: 2 },
  { id: 'node-inventory-db', label: 'Inventory DB', type: 'database', pos: [10, -1, -8], color: COLORS.gold, size: 1.5, appearsInStep: 2 },
  { id: 'node-alert-sentry', label: 'Alert Sentry', type: 'service', pos: [-4, 3.5, -9], color: COLORS.cyan, size: 1.6, appearsInStep: 2 },
  { id: 'node-retry-queue', label: 'Dead-Letter Queue', type: 'queue', pos: [-9, 2, -14], color: COLORS.wireSuccess, size: 1.6, appearsInStep: 4 },
  { id: 'node-supplier-hub', label: 'Supplier Gateway', type: 'integration', pos: [5, 3.5, -16], color: COLORS.gold, size: 1.5, appearsInStep: 2 },
]

// Conduits [fromIdx, toIdx, appearsInStep, isFailurePath]
const CONDUITS: Array<{ from: number; to: number; appearsInStep: number; isFailurePath?: boolean }> = [
  { from: 0, to: 1, appearsInStep: 1 },
  { from: 1, to: 2, appearsInStep: 1 },
  { from: 2, to: 3, appearsInStep: 2 },
  { from: 3, to: 4, appearsInStep: 2 },
  { from: 3, to: 5, appearsInStep: 2 },
  { from: 5, to: 6, appearsInStep: 4 }, // Reconnects via Dead-Letter Queue in Step 4
  { from: 5, to: 7, appearsInStep: 2, isFailurePath: true }, // Fails in Step 3
]

// ─────────────────────────────────────────────────────────────
// 3D Camera Travel Animation
// ─────────────────────────────────────────────────────────────
function StageCamera({ activeStep }: { activeStep: number }) {
  const { camera } = useThree()
  const targetPos = useRef(new THREE.Vector3(0, 4, 18))
  const targetLook = useRef(new THREE.Vector3(0, 1, 0))

  const stepCameras = useMemo(
    () => [
      { pos: new THREE.Vector3(-4, 3, 16), look: new THREE.Vector3(-4, 2, 4) }, // 0: Input Idea
      { pos: new THREE.Vector3(-2, 4, 14), look: new THREE.Vector3(0, 1.5, 0) }, // 1: Parse & Gateway
      { pos: new THREE.Vector3(0, 6, 20), look: new THREE.Vector3(0, 1, -5) }, // 2: Living Graph Mesh
      { pos: new THREE.Vector3(-3, 5, 8), look: new THREE.Vector3(-4, 3.5, -9) }, // 3: Low-stock SPOF Anomaly
      { pos: new THREE.Vector3(-5, 6, 12), look: new THREE.Vector3(-7, 2.5, -12) }, // 4: Healed Queue Path
      { pos: new THREE.Vector3(0, 10, 24), look: new THREE.Vector3(0, 1, -6) }, // 5: Multi-View Exploration
    ],
    []
  )

  useFrame((state, delta) => {
    const clampedDelta = clampFrameDelta(delta)
    const cfg = stepCameras[activeStep] || stepCameras[0]

    // Mouse pointer parallax
    const px = state.pointer.x * 1.5
    const py = state.pointer.y * 1.5

    targetPos.current.set(cfg.pos.x + px, cfg.pos.y + py, cfg.pos.z)
    targetLook.current.set(cfg.look.x + px * 0.3, cfg.look.y + py * 0.3, cfg.look.z)

    camera.position.lerp(targetPos.current, Math.min(1, clampedDelta * 4))
    const currentLook = new THREE.Vector3()
    camera.getWorldDirection(currentLook)
    camera.lookAt(targetLook.current)
  })

  return null
}

// ─────────────────────────────────────────────────────────────
// Floor Coordinate Spatial Grid
// ─────────────────────────────────────────────────────────────
function SpatialFloor() {
  const gridMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: COLORS.wire },
          uAccent: { value: COLORS.cyan },
          uTime: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform vec3 uAccent;
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vec2 grid = abs(fract(vUv * 60.0 - 0.5) - 0.5) / fwidth(vUv * 60.0);
            float line = min(grid.x, grid.y);
            float a = 1.0 - min(line, 1.0);
            float dist = length(vUv - 0.5);
            float wave = sin(dist * 40.0 - uTime * 1.5) * 0.5 + 0.5;
            vec3 col = mix(uColor, uAccent, wave * 0.3);
            float fade = smoothstep(0.5, 0.05, dist);
            gl_FragColor = vec4(col, a * fade * 0.28);
          }
        `,
        transparent: true,
        depthWrite: false,
      }),
    []
  )

  useFrame(({ clock }) => {
    gridMat.uniforms.uTime.value = clock.elapsedTime
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6, -10]}>
      <planeGeometry args={[250, 250]} />
      {/* @ts-ignore */}
      <primitive object={gridMat} attach="material" />
    </mesh>
  )
}

// ─────────────────────────────────────────────────────────────
// Dynamic Semantic Nodes
// ─────────────────────────────────────────────────────────────
function LivingNodes({ activeStep }: { activeStep: number }) {
  const groupRef = useRef<THREE.Group>(null)
  const isAnomaly = activeStep === 3
  const isHealed = activeStep >= 4

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const time = clock.elapsedTime

    groupRef.current.children.forEach((child, idx) => {
      const node = VISUAL_NODES[idx]
      if (!node) return

      const isVisible = activeStep >= node.appearsInStep
      const targetScale = isVisible ? 1 : 0.001
      child.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1)

      // Float animation
      if (isVisible) {
        child.position.y = node.pos[1] + Math.sin(time * 2 + idx * 0.8) * 0.15
        child.rotation.y = time * 0.4 + idx * 0.5
      }
    })
  })

  return (
    <group ref={groupRef}>
      {VISUAL_NODES.map((node) => {
        const isSentry = node.id === 'node-alert-sentry'
        const nodeColor = isSentry && isAnomaly ? COLORS.red : isSentry && isHealed ? COLORS.wireSuccess : node.color

        return (
          <group key={node.id} position={node.pos}>
            {/* Core Solid Entity */}
            <mesh>
              <sphereGeometry args={[node.size * 0.45, 20, 20]} />
              <meshStandardMaterial
                color={nodeColor}
                emissive={nodeColor}
                emissiveIntensity={isSentry && isAnomaly ? 2.5 : 1.2}
                roughness={0.2}
                metalness={0.8}
              />
            </mesh>

            {/* Outer Holographic Cage */}
            <mesh>
              <icosahedronGeometry args={[node.size * 0.7, 1]} />
              <meshBasicMaterial color={nodeColor} wireframe transparent opacity={0.6} />
            </mesh>

            {/* Orbiting Ring */}
            <mesh rotation={[Math.PI / 3, 0, 0]}>
              <torusGeometry args={[node.size * 0.95, 0.025, 8, 24]} />
              <meshBasicMaterial color={COLORS.chalk} transparent opacity={0.3} />
            </mesh>

            <pointLight color={nodeColor} intensity={isSentry && isAnomaly ? 3.5 : 1.5} distance={10} />
          </group>
        )
      })}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
// Glowing Conduits & Flow Packets
// ─────────────────────────────────────────────────────────────
function ConduitsAndPackets({ activeStep }: { activeStep: number }) {
  const isAnomaly = activeStep === 3
  const packetMeshRefs = useRef<(THREE.Mesh | null)[]>([])

  const activeConduits = useMemo(() => {
    return CONDUITS.map((c) => {
      const fromNode = VISUAL_NODES[c.from]
      const toNode = VISUAL_NODES[c.to]
      const pA = new THREE.Vector3(...fromNode.pos)
      const pB = new THREE.Vector3(...toNode.pos)
      const isVisible = activeStep >= c.appearsInStep
      const isFailing = isAnomaly && c.isFailurePath

      return {
        ...c,
        curve: new THREE.LineCurve3(pA, pB),
        geometry: new THREE.BufferGeometry().setFromPoints([pA, pB]),
        isVisible,
        isFailing,
        color: isFailing ? COLORS.wireWarning : isVisible ? COLORS.wireActive : COLORS.wire,
      }
    })
  }, [activeStep, isAnomaly])

  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    activeConduits.forEach((c, idx) => {
      const mesh = packetMeshRefs.current[idx]
      if (!mesh || !c.isVisible) return

      // Traveling packet position
      const speed = c.isFailing ? 0.05 : 0.4
      const progress = (time * speed + idx * 0.25) % 1
      const point = c.curve.getPoint(progress)
      mesh.position.copy(point)
    })
  })

  return (
    <group>
      {activeConduits.map((c, i) => (
        <group key={i}>
          {/* Conduit Line */}
          {/* @ts-ignore */}
          <line geometry={c.geometry}>
            {/* @ts-ignore */}
            <lineBasicMaterial
              color={c.color}
              transparent
              opacity={c.isVisible ? 0.75 : 0.15}
              linewidth={c.isFailing ? 2.5 : 1.5}
            />
          </line>

          {/* Flowing Data Packet */}
          {c.isVisible && (
            <mesh ref={(el) => (packetMeshRefs.current[i] = el)}>
              <sphereGeometry args={[0.18, 10, 10]} />
              <meshStandardMaterial
                color={c.isFailing ? COLORS.red : COLORS.packet}
                emissive={c.isFailing ? COLORS.red : COLORS.packet}
                emissiveIntensity={2.2}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

// ─────────────────────────────────────────────────────────────
// Master Scene Root
// ─────────────────────────────────────────────────────────────
function MasterIntroStage({ activeStep }: { activeStep: number }) {
  const { scene } = useThree()

  useEffect(() => {
    scene.background = COLORS.ink
    scene.fog = new THREE.FogExp2(COLORS.ink, 0.015)
  }, [scene])

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[8, 18, 12]} intensity={1.1} color={COLORS.chalk} />
      <pointLight position={[0, 12, 6]} intensity={1.8} color={COLORS.cyan} />

      <SpatialFloor />
      <LivingNodes activeStep={activeStep} />
      <ConduitsAndPackets activeStep={activeStep} />
      <StageCamera activeStep={activeStep} />
    </>
  )
}

// ─────────────────────────────────────────────────────────────
// High-Performance 2D Static SVG Fallback
// ─────────────────────────────────────────────────────────────
function StaticStageFallback({ activeStep }: { activeStep: number }) {
  const isAnomaly = activeStep === 3
  const isHealed = activeStep >= 4

  return (
    <div className="h-full w-full flex items-center justify-center p-6 bg-blueprint-ink" aria-hidden="true">
      <svg viewBox="0 0 600 320" className="w-full max-w-2xl h-auto">
        <defs>
          <radialGradient id="node-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#4CB8C4" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#060E18" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Connections */}
        <line x1="100" y1="160" x2="200" y2="160" stroke="#4CB8C4" strokeWidth="2" opacity="0.8" />
        <line x1="200" y1="160" x2="320" y2="160" stroke="#4CB8C4" strokeWidth="2" opacity="0.8" />
        <line x1="320" y1="160" x2="440" y2="100" stroke="#4CB8C4" strokeWidth="2" opacity="0.8" />
        <line x1="440" y1="100" x2="520" y2="100" stroke="#A67C3D" strokeWidth="2" opacity="0.8" />
        <line
          x1="320"
          y1="160"
          x2="440"
          y2="220"
          stroke={isAnomaly ? '#D9415D' : isHealed ? '#6E8B5C' : '#4CB8C4'}
          strokeWidth={isAnomaly ? '3' : '2'}
        />

        {/* Nodes */}
        <circle cx="100" cy="160" r="14" fill="#060E18" stroke="#A67C3D" strokeWidth="2.5" />
        <text x="100" y="195" fill="#C9D6E3" fontSize="9" fontFamily="monospace" textAnchor="middle">
          Store Lead
        </text>

        <circle cx="200" cy="160" r="16" fill="#060E18" stroke="#C9D6E3" strokeWidth="2.5" />
        <text x="200" y="195" fill="#C9D6E3" fontSize="9" fontFamily="monospace" textAnchor="middle">
          Dashboard
        </text>

        <circle cx="320" cy="160" r="20" fill="#060E18" stroke="#4CB8C4" strokeWidth="3" />
        <text x="320" y="200" fill="#4CB8C4" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          API Gateway
        </text>

        <circle cx="440" cy="100" r="16" fill="#060E18" stroke="#4CB8C4" strokeWidth="2.5" />
        <text x="440" y="75" fill="#C9D6E3" fontSize="9" fontFamily="monospace" textAnchor="middle">
          Stock Service
        </text>

        <circle cx="520" cy="100" r="14" fill="#060E18" stroke="#A67C3D" strokeWidth="2.5" />
        <text x="520" y="75" fill="#A67C3D" fontSize="9" fontFamily="monospace" textAnchor="middle">
          Inventory DB
        </text>

        <circle
          cx="440"
          cy="220"
          r="18"
          fill="#060E18"
          stroke={isAnomaly ? '#D9415D' : isHealed ? '#6E8B5C' : '#4CB8C4'}
          strokeWidth="3"
        />
        <text
          x="440"
          y="255"
          fill={isAnomaly ? '#D9415D' : '#C9D6E3'}
          fontSize="9"
          fontFamily="monospace"
          fontWeight="bold"
          textAnchor="middle"
        >
          {isAnomaly ? 'SPOF ALERT' : 'Alert Sentry'}
        </text>
      </svg>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Public IntroScene Component
// ─────────────────────────────────────────────────────────────
export default memo(function IntroScene({ activeStep }: IntroSceneProps) {
  const reducedMotion = useReducedMotion()

  if (reducedMotion) {
    return <StaticStageFallback activeStep={activeStep} />
  }

  return (
    <div className="h-full w-full relative" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 4, 18], fov: 50, near: 0.1, far: 400 }}
        dpr={[1, Math.min(getPreferredDevicePixelRatio(), 1.5)]}
        resize={{ scroll: false, debounce: { resize: 120, scroll: 40 } }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      >
        <MasterIntroStage activeStep={activeStep} />
      </Canvas>
    </div>
  )
})
