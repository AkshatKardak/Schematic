import React, { useRef, useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { RoundedBox, Html, Float, Line } from '@react-three/drei'
import * as THREE from 'three'

interface NodeConfig {
  id: string
  label: string
  sublabel: string
  x: number
  y: number
  z: number
  status: string
  color: string
}

const LOGIN_NODES: NodeConfig[] = [
  { id: '1', label: 'IDENTITY', sublabel: 'CLIENT PAYLOAD', x: -2.6, y: 1.5, z: 0, status: 'VERIFIED', color: '#A67C3D' },
  { id: '2', label: 'TLS 1.3', sublabel: 'CRYPTO GATE', x: -0.1, y: 0.5, z: 0.4, status: 'ACTIVE', color: '#4CB8C4' },
  { id: '3', label: 'JWT CLAIM', sublabel: 'AUTHORIZER', x: 2.5, y: -0.5, z: -0.2, status: 'VALIDATED', color: '#A67C3D' },
  { id: '4', label: '3D CANVAS', sublabel: 'SPATIAL ENGINE', x: 0.0, y: -1.7, z: 0.2, status: 'ONLINE', color: '#C9D6E3' },
]

const REGISTER_NODES: NodeConfig[] = [
  { id: '1', label: 'NEW ARCHITECT', sublabel: 'IDENTITY SEED', x: -2.6, y: 1.5, z: 0, status: 'INITIALIZING', color: '#4CB8C4' },
  { id: '2', label: 'BCRYPT HASH', sublabel: 'PASS PROVISION', x: -0.1, y: 0.5, z: 0.4, status: 'SALTED', color: '#A67C3D' },
  { id: '3', label: 'WORKSPACE', sublabel: 'SCHEMA ALLOCATOR', x: 2.5, y: -0.5, z: -0.2, status: 'CREATED', color: '#4CB8C4' },
  { id: '4', label: 'SCHEMATIC v2', sublabel: 'FULL ENGINE', x: 0.0, y: -1.7, z: 0.2, status: 'UNLOCKED', color: '#C9D6E3' },
]

const EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [0, 3],
]

// ─── Particle Star Field in R3F ──────────────────────────────────────────────
function ParticleField({ count = 70 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null)

  const [positions, colors] = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const palette = ['#A67C3D', '#4CB8C4', '#C9D6E3', '#30465C']

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2

      const c = new THREE.Color(palette[Math.floor(Math.random() * palette.length)])
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
    }
    return [pos, col]
  }, [count])

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.03
      pointsRef.current.rotation.x += delta * 0.015
    }
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.06} vertexColors transparent opacity={0.65} sizeAttenuation />
    </points>
  )
}

// ─── Animated Pulsing Laser Wire Connections ───────────────────────────
function AnimatedEdgeLine({ start, end, color = '#A67C3D' }: { start: [number, number, number]; end: [number, number, number]; color?: string }) {
  const lineRef = useRef<any>(null)
  const packetRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = (clock.getElapsedTime() * 0.8) % 1
    if (packetRef.current) {
      packetRef.current.position.x = start[0] + (end[0] - start[0]) * t
      packetRef.current.position.y = start[1] + (end[1] - start[1]) * t
      packetRef.current.position.z = start[2] + (end[2] - start[2]) * t
    }
  })

  return (
    <group>
      <Line points={[start, end]} color={color} lineWidth={1.2} transparent opacity={0.4} dashScale={2} />
      <mesh ref={packetRef}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshBasicMaterial color={color === '#A67C3D' ? '#4CB8C4' : '#A67C3D'} />
      </mesh>
    </group>
  )
}

// ─── 3D Spatial Node Component ────────────────────────────────────────────────
function SpatialNode({ node }: { node: NodeConfig }) {
  const meshRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = node.y + Math.sin(state.clock.getElapsedTime() * 1.5 + Number(node.id)) * 0.08
    }
  })

  return (
    <group
      ref={meshRef}
      position={[node.x, node.y, node.z]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Outer Wireframe Shell */}
      <mesh>
        <boxGeometry args={[1.5, 0.7, 0.45]} />
        <meshBasicMaterial color={hovered ? '#4CB8C4' : node.color} wireframe transparent opacity={hovered ? 0.8 : 0.35} />
      </mesh>

      {/* Main Solid Core */}
      <RoundedBox args={[1.35, 0.58, 0.35]} radius={0.06} smoothness={4}>
        <meshStandardMaterial
          color={node.color}
          roughness={0.25}
          metalness={0.7}
          emissive={node.color}
          emissiveIntensity={hovered ? 0.35 : 0.1}
        />
      </RoundedBox>

      {/* Pulsing Status Dot */}
      <mesh position={[-0.5, 0.18, 0.2]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color={node.color === '#4CB8C4' ? '#4CB8C4' : '#A67C3D'} />
      </mesh>

      {/* Html Label Overlay */}
      <Html position={[0, 0, 0.22]} center className="pointer-events-none select-none">
        <div className="flex flex-col items-center justify-center text-center w-28">
          <span className="font-mono text-[9px] uppercase tracking-widest text-blueprint-ink font-extrabold leading-tight">
            {node.label}
          </span>
          <span className="font-mono text-[7px] uppercase tracking-wider text-blueprint-ink/75 font-semibold mt-0.5">
            {node.sublabel}
          </span>
        </div>
      </Html>

      {/* Status Badge Attached Below */}
      <Html position={[0, -0.45, 0]} center className="pointer-events-none select-none">
        <div className="bg-blueprint-ink/90 border border-chalk-line/20 rounded px-1.5 py-0.5 shadow-lg backdrop-blur-sm flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-signal-cyan animate-pulse" />
          <span className="font-mono text-[7px] uppercase tracking-widest text-chalk-line/70 font-semibold">
            {node.status}
          </span>
        </div>
      </Html>
    </group>
  )
}

// ─── Camera Parallax Driver ──────────────────────────────────────────────────
function CameraParallax({ pointer }: { pointer: { x: number; y: number } }) {
  const { camera } = useThree()
  const current = useRef({ x: 0, y: 0 })

  useFrame(() => {
    current.current.x += (pointer.x - current.current.x) * 0.03
    current.current.y += (pointer.y - current.current.y) * 0.03

    camera.rotation.y = current.current.x * 0.14
    camera.rotation.x = current.current.y * 0.1
  })

  return null
}

// ─── Main 3D Canvas Scene ─────────────────────────────────────────────────────
function AuthScene3D({ nodes, pointer }: { nodes: NodeConfig[]; pointer: { x: number; y: number } }) {
  const nodePositions = useMemo(() => nodes.map((n) => [n.x, n.y, n.z] as [number, number, number]), [nodes])

  return (
    <group>
      <CameraParallax pointer={pointer} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} color="#C9D6E3" />
      <pointLight position={[-4, -3, 3]} intensity={0.6} color="#4CB8C4" />
      <pointLight position={[4, 3, 3]} intensity={0.8} color="#A67C3D" />

      <ParticleField count={80} />

      {/* Render Edges */}
      {EDGES.map(([src, dst], idx) => (
        <AnimatedEdgeLine
          key={idx}
          start={nodePositions[src]}
          end={nodePositions[dst]}
          color={idx % 2 === 0 ? '#A67C3D' : '#4CB8C4'}
        />
      ))}

      {/* Render Nodes inside Float wrapper */}
      <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.3}>
        {nodes.map((node) => (
          <SpatialNode key={node.id} node={node} />
        ))}
      </Float>
    </group>
  )
}

// ─── AuthLeftPanel Component ──────────────────────────────────────────────────
export default function AuthLeftPanel({ type }: { type: 'login' | 'register' }) {
  const [pointer, setPointer] = useState({ x: 0, y: 0 })
  const nodes = type === 'login' ? LOGIN_NODES : REGISTER_NODES

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const y = -((e.clientY - rect.top) / rect.height - 0.5) * 2
    setPointer({ x, y })
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      className="hidden lg:flex flex-col justify-between w-1/2 h-full relative border-r border-chalk-line/15 bg-blueprint-ink overflow-hidden select-none"
      style={{
        backgroundImage: `
          radial-gradient(circle at 15% 20%, rgba(166, 124, 61, 0.12) 0%, transparent 45%),
          radial-gradient(circle at 85% 80%, rgba(76, 184, 196, 0.12) 0%, transparent 50%),
          linear-gradient(to right, rgba(201, 214, 227, 0.03) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(201, 214, 227, 0.03) 1px, transparent 1px)
        `,
        backgroundSize: '100% 100%, 100% 100%, 32px 32px, 32px 32px',
      }}
    >
      {/* Laser Scanning Beam Line Animation */}
      <div className="pointer-events-none absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-brass/10 to-transparent animate-scan-beam" />

      {/* Blueprint Corner Overlay Crosshairs */}
      <div className="pointer-events-none absolute top-4 left-4 font-mono text-[9px] text-chalk-line/30">
        ┌─ [SYS_GRID: 0x4F8]
      </div>
      <div className="pointer-events-none absolute top-4 right-4 font-mono text-[9px] text-chalk-line/30">
        [SPATIAL_SYNC: 60FPS] ─┐
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 font-mono text-[9px] text-chalk-line/30">
        └─ [GPU_ACCEL: TRUE]
      </div>
      <div className="pointer-events-none absolute bottom-4 right-4 font-mono text-[9px] text-chalk-line/30">
        [SECURITY: TLS 1.3] ─┘
      </div>

      {/* Top Header Section */}
      <div className="p-8 z-10 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link to="/" className="font-heading font-extrabold text-brass text-2xl tracking-widest uppercase hover:text-polished-brass transition-colors">
              SCHEMATIC
            </Link>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-brass/30 bg-brass/10 font-mono text-[9px] uppercase tracking-widest text-brass font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-brass animate-ping" />
              v2.4 SPATIAL
            </span>
          </div>
          <p className="font-mono text-xs text-chalk-line/50 mt-1 uppercase tracking-widest flex items-center gap-2">
            <span>3D Spatial Flow Engine</span>
            <span className="text-chalk-line/20">//</span>
            <span className="text-signal-cyan font-semibold">
              {type === 'login' ? 'AUTHENTICATION GATEWAY' : 'ARCHITECT INITIALIZATION'}
            </span>
          </p>
        </div>
      </div>

      {/* Middle Interactive 3D Canvas */}
      <div className="absolute inset-0 z-0">
        <Canvas camera={{ position: [0, 0, 5.8], fov: 45 }} gl={{ antialias: true, alpha: true }}>
          <AuthScene3D nodes={nodes} pointer={pointer} />
        </Canvas>
      </div>

      {/* Floating HUD Cards & Feature Highlights overlaying left side */}
      <div className="px-8 z-10 pointer-events-none max-w-sm">
        {type === 'login' ? (
          <div className="space-y-3">
            {/* Live Security HUD Widget */}
            <div className="pointer-events-auto rounded border border-chalk-line/15 bg-blueprint-ink/80 backdrop-blur-md p-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-2">
                <span className="font-mono text-[10px] text-brass uppercase tracking-widest font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-brass" />
                  SECURITY TELEMETRY
                </span>
                <span className="font-mono text-[9px] text-signal-cyan">99.98% SYNC</span>
              </div>
              <p className="font-body text-xs text-chalk-line/75 leading-relaxed">
                Zero-trust 3D spatial state persistence with TLS 1.3 protocol & encrypted session graph claims.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="font-mono text-[9px] text-chalk-line/40 uppercase tracking-wider bg-chalk-line/5 border border-chalk-line/10 rounded px-2 py-0.5">
                  AES-256
                </span>
                <span className="font-mono text-[9px] text-chalk-line/40 uppercase tracking-wider bg-chalk-line/5 border border-chalk-line/10 rounded px-2 py-0.5">
                  JWT HANDSHAKE
                </span>
                <span className="font-mono text-[9px] text-brass uppercase tracking-wider bg-brass/10 border border-brass/20 rounded px-2 py-0.5 font-bold">
                  60 FPS CANVAS
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Architect Suite HUD Widget */}
            <div className="pointer-events-auto rounded border border-chalk-line/15 bg-blueprint-ink/80 backdrop-blur-md p-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-2">
                <span className="font-mono text-[10px] text-signal-cyan uppercase tracking-widest font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-signal-cyan animate-pulse" />
                  ARCHITECT SUITE INCLUDED
                </span>
                <span className="font-mono text-[9px] text-brass">FREE TIER</span>
              </div>
              <ul className="space-y-1.5 font-mono text-[11px] text-chalk-line/80">
                <li className="flex items-center gap-2">
                  <span className="text-brass font-bold">✓</span> Unlimited 3D Flow Explainer Cards
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-brass font-bold">✓</span> Real-Time Multi-User Spatial Cursors
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-brass font-bold">✓</span> 1-Click Interactive WebGL Embeds
                </li>
              </ul>
              <div className="mt-3 pt-2 border-t border-chalk-line/10 flex items-center justify-between text-[9px] font-mono text-chalk-line/50">
                <span>NO CREDIT CARD REQUIRED</span>
                <span className="text-brass font-bold">INSTANT ACCESS →</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Telemetry Bar */}
      <div className="p-8 z-10">
        <div className="flex items-center justify-between border-t border-chalk-line/15 pt-4 bg-blueprint-ink/60 backdrop-blur-xs rounded px-3 py-2 border border-chalk-line/10">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-signal-cyan animate-pulse" />
            <span className="font-mono text-[10px] text-chalk-line/60 uppercase tracking-widest">
              [READY] Spatial tilt parallax & laser topology online
            </span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[10px]">
            <span className="text-chalk-line/40 hidden xl:inline">LATENCY: 12ms</span>
            <span className="text-brass font-bold uppercase tracking-widest">
              {type === 'login' ? 'SECURE TLS 1.3' : 'PROVISIONING READY'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
