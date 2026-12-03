import { useState, useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export interface XRSceneGraph {
  title?: string | null
  nodes?: Array<{
    id?: string
    label?: string
    type?: string
    position?: [number, number, number] | { x: number; y: number; z: number }
    color?: string
  }>
  edges?: Array<{
    from_node?: string
    to_node?: string
    label?: string
    animated?: boolean
  }>
  stages?: any[]
}

interface XRSceneProps {
  sceneConfig?: XRSceneGraph | null
  onClose: () => void
}

function XRWorld({ sceneConfig }: { sceneConfig?: XRSceneGraph | null }) {
  const groupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.05
    }
  })

  const nodes = sceneConfig?.nodes || []

  return (
    <group ref={groupRef} position={[0, 0, -5]}>
      {/* Spatial Reference Grid */}
      <gridHelper args={[20, 20, '#A67C3D', '#1A4A6E']} position={[0, -2, 0]} />

      {/* Nodes */}
      {nodes.map((node, idx) => {
        const rawPos = node.position
        const pos: [number, number, number] = Array.isArray(rawPos)
          ? rawPos
          : rawPos
          ? [rawPos.x, rawPos.y, rawPos.z]
          : [0, 0, 0]

        return (
          <group key={node.id || idx} position={[pos[0], pos[1], pos[2]]}>
            <mesh>
              <icosahedronGeometry args={[0.5, 1]} />
              <meshStandardMaterial
                color={node.color || '#4CB8C4'}
                emissive={node.color || '#4CB8C4'}
                emissiveIntensity={0.5}
                wireframe
              />
            </mesh>
            <pointLight color={node.color || '#4CB8C4'} intensity={1.5} distance={4} />
          </group>
        )
      })}
    </group>
  )
}

export default function XRScene({ sceneConfig, onClose }: XRSceneProps) {
  const [xrSupported, setXrSupported] = useState<boolean | null>(null)
  const [activeSession, setActiveSession] = useState<'ar' | 'vr' | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && 'xr' in navigator && (navigator as any).xr) {
      const xr = (navigator as any).xr
      Promise.all([
        xr.isSessionSupported('immersive-ar').catch(() => false),
        xr.isSessionSupported('immersive-vr').catch(() => false),
      ]).then(([ar, vr]) => {
        setXrSupported(ar || vr)
      })
    } else {
      setXrSupported(false)
    }
  }, [])

  const startSession = async (mode: 'immersive-ar' | 'immersive-vr') => {
    if (typeof window !== 'undefined' && 'xr' in navigator && (navigator as any).xr) {
      try {
        const session = await (navigator as any).xr.requestSession(mode, {
          optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
        })
        setActiveSession(mode === 'immersive-ar' ? 'ar' : 'vr')
        session.addEventListener('end', () => setActiveSession(null))
      } catch (err) {
        console.warn('Failed to start WebXR session:', err)
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-blueprint-ink/95 text-blueprint-paper animate-fade-in">
      {/* XR Mode Top Bar */}
      <div className="flex items-center justify-between border-b border-chalk-line/10 bg-blueprint-ink px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded bg-brass/20 border border-brass/40 px-2 py-0.5 font-mono text-xs text-brass uppercase tracking-widest font-bold">
            Spatial 3D Orbit View
          </span>
          <span className="font-mono text-xs text-chalk-line/60">
            {sceneConfig?.title || 'Interactive 3D Stage'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {xrSupported && (
            <>
                <button
                type="button"
                onClick={() => startSession('immersive-ar')}
                className="btn-ghost text-xs"
              >
                Experimental AR Pass-Through
              </button>
              <button
                type="button"
                onClick={() => startSession('immersive-vr')}
                className="btn-brass text-xs"
              >
                Experimental WebXR View
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-chalk-line/20 px-3 py-1 font-mono text-xs text-chalk-line/60 hover:text-chalk-line"
          >
            Exit XR Viewer ✕
          </button>
        </div>
      </div>

      {/* Screen Reader Alternative listing stage titles */}
      <div className="sr-only" aria-live="polite">
        Architecture 3D Graph: {(sceneConfig?.stages || []).length} stages, {(sceneConfig?.nodes || []).length} nodes.
        Stages: {(sceneConfig?.stages || []).map((s: any, i: number) => `0${i + 1}: ${s.title || s.name || `Stage ${i + 1}`}`).join(', ')}.
      </div>

      {/* Main 3D Canvas / Fallback notification */}
      <div className="relative flex-1">
        {(!sceneConfig?.nodes || sceneConfig.nodes.length === 0) && (
          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
            <div className="rounded border border-chalk-line/20 bg-blueprint-ink/80 px-4 py-2 font-mono text-xs text-chalk-line/70">
              No nodes defined for this stage
            </div>
          </div>
        )}
        <Canvas
          camera={{ fov: 60, position: [0, 2, 8] }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.8} />
          <directionalLight position={[5, 10, 5]} intensity={1.2} />
          <XRWorld sceneConfig={sceneConfig} />
        </Canvas>

        {xrSupported === false && (
          <div className="absolute bottom-6 left-6 max-w-md rounded-sm border border-brass/30 bg-blueprint-ink p-4">
            <p className="font-mono text-xs font-bold text-brass uppercase tracking-widest">
              WebXR Not Detected
            </p>
            <p className="font-body text-xs text-chalk-line/70 mt-1">
              Your current device/browser does not have an active AR camera or VR headset attached. Rendering in high-precision WebGL Spatial Simulation mode.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
