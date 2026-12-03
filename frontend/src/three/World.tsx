import {
  useEffect,
  useMemo,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
  type RefObject,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, DepthOfField } from '@react-three/postprocessing'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import useReducedMotion from '../hooks/useReducedMotion'
import { clampFrameDelta } from '../lib/motion'
import { setEngineProgress } from '../lib/engineProgress'
import { useUIStore } from '../stores/uiStore'
import { detectPerformanceTier, TIER_CONFIGS, type PerformanceTier, type TierConfig } from './performanceTier'

gsap.registerPlugin(ScrollTrigger)

export const WORLD_NODE_COUNT = 10
export const MAX_WORLD_PARTICLES = 600

export interface ProjectedNodeScreenInfo {
  id: string
  ndcX: number
  ndcY: number
  screenX: number
  screenY: number
  radiusPx: number
}

export interface WorldDebugState {
  tier: PerformanceTier
  activeScene: number
  scrollProgress: number
  nodePositions: [number, number, number][]
  fps?: number
}

declare global {
  interface Window {
    __SCHEMATIC_PROJECTED_NODES__?: ProjectedNodeScreenInfo[]
    __SCHEMATIC_WORLD_STATE__?: WorldDebugState
    __SCHEMATIC_ENABLE_FPS_DEBUG__?: boolean
  }
}

// Persistent topology edges connecting the 10 shared graph nodes
const CONDUIT_PAIRS: readonly [number, number, string][] = [
  [0, 1, '#4CB8C4'], // HTTPS / Ingress
  [0, 2, '#4CB8C4'],
  [1, 3, '#A67C3D'], // Core RPC
  [2, 4, '#A67C3D'],
  [2, 5, '#D97706'], // Event / Queue
  [3, 6, '#6E8B5C'], // Data / Storage
  [4, 7, '#6E8B5C'],
  [5, 7, '#D97706'],
  [6, 8, '#4CB8C4'],
  [7, 9, '#6E8B5C'],
  [3, 4, '#4CB8C4'], // Redundant cross-link for failover
]

const COLOR_HEALTHY_CYAN = new THREE.Color('#4CB8C4')
const COLOR_BRASS = new THREE.Color('#A67C3D')
const COLOR_SAGE = new THREE.Color('#6E8B5C')
const COLOR_AMBER = new THREE.Color('#D97706')
const COLOR_FAIL_RED = new THREE.Color('#D9415D')
const COLOR_DESAT = new THREE.Color('#526071')
const COLOR_INK = new THREE.Color('#060E18')
const COLOR_WIRE = new THREE.Color('#1A4A6E')
const COLOR_CHALK = new THREE.Color('#C9D6E3')

const BASE_NODE_COLORS: readonly THREE.Color[] = [
  COLOR_HEALTHY_CYAN,
  COLOR_BRASS,
  COLOR_AMBER,
  COLOR_HEALTHY_CYAN,
  COLOR_BRASS,
  COLOR_AMBER,
  COLOR_SAGE,
  COLOR_SAGE,
  COLOR_HEALTHY_CYAN,
  COLOR_BRASS,
]

// ── Per-scene node position formations (pre-allocated constants, zero GC) ──
const SCENE_CORE_ORIGIN = new THREE.Vector3(6.5, 0, 0)

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function fillHeroFormation(out: THREE.Vector3[], scales: number[], localU: number): void {
  // Particles converge into glowing core (0..0.35), then core extrudes into first 3 nodes
  const extrude = smoothstep(0.2, 0.9, localU)
  const first3: [number, number, number][] = [
    [5.8, 1.4 * extrude, 1.6 * extrude],
    [8.2, -0.3 * extrude, -1.2 * extrude],
    [10.6, -1.6 * extrude, -3.5 * extrude],
  ]
  for (let i = 0; i < WORLD_NODE_COUNT; i++) {
    if (i < 3) {
      out[i].set(
        THREE.MathUtils.lerp(SCENE_CORE_ORIGIN.x, first3[i][0], extrude),
        THREE.MathUtils.lerp(SCENE_CORE_ORIGIN.y, first3[i][1], extrude),
        THREE.MathUtils.lerp(SCENE_CORE_ORIGIN.z, first3[i][2], extrude),
      )
      scales[i] = 0.65 + 0.55 * extrude
    } else {
      // Other 7 nodes rest inside core ready to emerge in Scene 2
      const angle = (i / WORLD_NODE_COUNT) * Math.PI * 2
      out[i].set(
        SCENE_CORE_ORIGIN.x + Math.cos(angle) * 0.4,
        SCENE_CORE_ORIGIN.y + Math.sin(angle) * 0.4,
        SCENE_CORE_ORIGIN.z,
      )
      scales[i] = 0.08 + 0.12 * extrude
    }
  }
}

function fillProblemFormation(out: THREE.Vector3[], scales: number[], localU: number): void {
  // Flat 2D diagram grid on z=0 plane cracks along conduits and lifts into 3D space
  const lift = smoothstep(0.32, 0.95, localU)
  for (let i = 0; i < WORLD_NODE_COUNT; i++) {
    const col = i % 5
    const row = Math.floor(i / 5)
    const flatX = (col - 2) * 3.1 + 3.0
    const flatY = (0.5 - row) * 3.2
    const liftedZ = (col - 2) * -2.6 + (row === 0 ? 1.8 : -2.2)
    const liftedY = flatY + Math.sin(i * 1.3) * 1.4
    out[i].set(flatX, THREE.MathUtils.lerp(flatY, liftedY, lift), liftedZ * lift)
    scales[i] = 0.85 + 0.15 * lift
  }
}

function fillHowItWorksFormation(out: THREE.Vector3[], scales: number[], localU: number): void {
  // 4 beats: words stream -> expand to layered graph -> packets flow -> compact share card
  const expand = smoothstep(0.15, 0.45, localU)
  const shareCollapse = smoothstep(0.75, 1.0, localU)
  for (let i = 0; i < WORLD_NODE_COUNT; i++) {
    const layer = Math.floor(i / 2.5)
    const rank = i % 3
    const gx = 2.0 + layer * 2.8
    const gy = (rank - 1) * 2.4
    const gz = (layer - 1.5) * -2.8

    // Stream-in row on left intake before expanding
    const sx = -2.0 + i * 0.9
    const sy = Math.sin(i * 0.7) * 0.4
    const sz = 0

    // Share-card framed cluster on right
    const cx = 4.2 + (i % 5) * 1.25
    const cy = (0.5 - Math.floor(i / 5)) * 1.8
    const cz = 0

    const ex = THREE.MathUtils.lerp(sx, gx, expand)
    const ey = THREE.MathUtils.lerp(sy, gy, expand)
    const ez = THREE.MathUtils.lerp(sz, gz, expand)

    out[i].set(
      THREE.MathUtils.lerp(ex, cx, shareCollapse),
      THREE.MathUtils.lerp(ey, cy, shareCollapse),
      THREE.MathUtils.lerp(ez, cz, shareCollapse),
    )
    scales[i] = THREE.MathUtils.lerp(0.95, 0.65, shareCollapse)
  }
}

function fillBreakItFormation(
  out: THREE.Vector3[],
  scales: number[],
  colors: THREE.Color[],
  localU: number,
  faultIdx: number,
): void {
  // Mesh around failing node: burst + downstream desaturation -> redundant node recovery
  const burst = smoothstep(0.12, 0.35, localU)
  const recover = smoothstep(0.68, 0.95, localU)
  const backupIdx = (faultIdx + 1) % WORLD_NODE_COUNT

  for (let i = 0; i < WORLD_NODE_COUNT; i++) {
    const ringAngle = (i / WORLD_NODE_COUNT) * Math.PI * 2
    const r = i === faultIdx ? 0 : 4.2 + (i % 2) * 1.4
    const bx = 5.0 + Math.cos(ringAngle) * r
    const by = Math.sin(ringAngle * 1.5) * 2.4
    const bz = Math.sin(ringAngle) * r * 0.65
    out[i].set(bx, by, bz)

    if (i === faultIdx) {
      const explodePulse = burst * (1 - recover)
      scales[i] = 1.1 + explodePulse * 0.55
      colors[i].copy(BASE_NODE_COLORS[i]).lerp(COLOR_FAIL_RED, burst * (1 - recover * 0.65))
    } else if (i === backupIdx) {
      scales[i] = 1.0 + recover * 0.45
      colors[i].copy(BASE_NODE_COLORS[i]).lerp(COLOR_HEALTHY_CYAN, recover)
    } else {
      // Downstream nodes desaturate during outage ripple then re-illuminate on failover
      const isDownstream = i > faultIdx
      const desatAmount = isDownstream ? burst * (1 - recover) : 0
      scales[i] = isDownstream ? 1.0 - desatAmount * 0.25 : 0.95
      colors[i].copy(BASE_NODE_COLORS[i]).lerp(COLOR_DESAT, desatAmount)
    }
  }
}

function getTemplateShapePos(shapeIdx: number, nodeIdx: number, target: THREE.Vector3): void {
  const cx = 5.5
  if (shapeIdx === 0) {
    // Pipeline
    target.set(cx - 5.5 + nodeIdx * 1.25, Math.sin(nodeIdx * 0.8) * 1.0, (nodeIdx - 4.5) * -0.9)
  } else if (shapeIdx === 1) {
    // Hub and Spoke
    if (nodeIdx === 0) {
      target.set(cx, 0.2, 0)
    } else {
      const a = ((nodeIdx - 1) / (WORLD_NODE_COUNT - 1)) * Math.PI * 2
      target.set(cx + Math.cos(a) * 4.5, Math.sin(a) * 3.0, Math.sin(a * 2) * 1.8)
    }
  } else if (shapeIdx === 2) {
    // Ring
    const a = (nodeIdx / WORLD_NODE_COUNT) * Math.PI * 2
    target.set(cx + Math.cos(a) * 4.8, Math.sin(a * 2) * 1.2, Math.sin(a) * 4.8)
  } else {
    // Branching Tree
    const depth = nodeIdx === 0 ? 0 : nodeIdx <= 2 ? 1 : nodeIdx <= 5 ? 2 : 3
    const rowOffsets = [0, nodeIdx - 1.5, nodeIdx - 4, nodeIdx - 7.5]
    target.set(cx + rowOffsets[depth] * 2.2, 3.2 - depth * 2.2, (depth - 1.5) * -1.8)
  }
}

const tmpShapeA = new THREE.Vector3()
const tmpShapeB = new THREE.Vector3()

function fillTemplatesFormation(
  out: THREE.Vector3[],
  scales: number[],
  localU: number,
  selectedPreset: number,
): void {
  // Morph smoothly between 4 shapes: pipeline -> hub -> ring -> tree
  const cycle = Math.min(2.999, Math.max(0, (localU + selectedPreset * 0.08) * 3))
  const idxA = Math.floor(cycle)
  const idxB = Math.min(3, idxA + 1)
  const blend = smoothstep(0.15, 0.85, cycle - idxA)
  for (let i = 0; i < WORLD_NODE_COUNT; i++) {
    getTemplateShapePos(idxA, i, tmpShapeA)
    getTemplateShapePos(idxB, i, tmpShapeB)
    out[i].lerpVectors(tmpShapeA, tmpShapeB, blend)
    scales[i] = 0.95
  }
}

function fillCtaFormation(out: THREE.Vector3[], scales: number[], localU: number): void {
  // Collapse back into the glowing core in front of the CTA glow
  const collapse = smoothstep(0.05, 0.88, localU)
  for (let i = 0; i < WORLD_NODE_COUNT; i++) {
    getTemplateShapePos(3, i, tmpShapeA)
    const angle = (i / WORLD_NODE_COUNT) * Math.PI * 2
    const rx = 5.5 + Math.cos(angle) * 0.35
    const ry = Math.sin(angle) * 0.35
    out[i].set(
      THREE.MathUtils.lerp(tmpShapeA.x, rx, collapse),
      THREE.MathUtils.lerp(tmpShapeA.y, ry, collapse),
      THREE.MathUtils.lerp(tmpShapeA.z, 0, collapse),
    )
    scales[i] = i === 0 ? THREE.MathUtils.lerp(1.0, 1.5, collapse) : THREE.MathUtils.lerp(0.95, 0.05, collapse)
  }
}

function evaluateSceneState(
  progress: number,
  targetPos: THREE.Vector3[],
  targetScales: number[],
  targetColors: THREE.Color[],
  camPosOut: THREE.Vector3,
  camTgtOut: THREE.Vector3,
  faultIdx: number,
  templatePreset: number,
): { activeScene: number; localU: number; flatGridOpacity: number; packetSpeedMul: number; dofActive: boolean } {
  const clamped = Math.max(0, Math.min(0.9999, progress))
  const sceneFloat = clamped * 6
  const activeScene = Math.min(5, Math.floor(sceneFloat))
  const localU = sceneFloat - activeScene

  for (let i = 0; i < WORLD_NODE_COUNT; i++) {
    targetColors[i].copy(BASE_NODE_COLORS[i])
  }

  let flatGridOpacity = 0
  let packetSpeedMul = 1.0
  let dofActive = false

  if (activeScene === 0) {
    // 1. Hero: dolly in, nodes in right corridor (left headline box clear)
    fillHeroFormation(targetPos, targetScales, localU)
    camPosOut.set(0.2, 1.4, THREE.MathUtils.lerp(23.5, 18.5, localU))
    camTgtOut.set(1.6, 0.0, -1.0)
  } else if (activeScene === 1) {
    // 2. The Problem: flat plane straight-on -> 15 deg tilt as boxes lift into 3D
    fillProblemFormation(targetPos, targetScales, localU)
    const tilt = smoothstep(0.3, 0.9, localU)
    flatGridOpacity = 1 - smoothstep(0.65, 1.0, localU) * 0.7
    camPosOut.set(THREE.MathUtils.lerp(2.5, -1.5, tilt), THREE.MathUtils.lerp(0.5, 5.8, tilt), 21.5)
    camTgtOut.set(2.5, 0, 0)
  } else if (activeScene === 2) {
    // 3. How it works: 4 keyframes on smooth curve
    fillHowItWorksFormation(targetPos, targetScales, localU)
    packetSpeedMul = localU > 0.45 && localU < 0.85 ? 2.2 : 1.0
    const pull = smoothstep(0.65, 1.0, localU)
    camPosOut.set(
      THREE.MathUtils.lerp(-1.0, 2.5, pull),
      THREE.MathUtils.lerp(4.5, 2.0, pull),
      THREE.MathUtils.lerp(18.0, 22.5, pull),
    )
    camTgtOut.set(THREE.MathUtils.lerp(4.5, 5.2, pull), 0, THREE.MathUtils.lerp(-2.5, 0, pull))
  } else if (activeScene === 3) {
    // 4. Break it: push in on failing node, then pull back to show blast radius
    fillBreakItFormation(targetPos, targetScales, targetColors, localU, faultIdx)
    const push = smoothstep(0.05, 0.32, localU) * (1 - smoothstep(0.45, 0.75, localU))
    dofActive = push > 0.25
    const fn = targetPos[faultIdx] || SCENE_CORE_ORIGIN
    camPosOut.set(
      THREE.MathUtils.lerp(1.5, fn.x - 1.5, push),
      THREE.MathUtils.lerp(4.0, fn.y + 1.4, push),
      THREE.MathUtils.lerp(20.5, fn.z + 7.5, push),
    )
    camTgtOut.set(THREE.MathUtils.lerp(4.5, fn.x, push), THREE.MathUtils.lerp(0, fn.y, push), THREE.MathUtils.lerp(0, fn.z, push))
  } else if (activeScene === 4) {
    // 5. Templates: orbit slowly around centroid
    fillTemplatesFormation(targetPos, targetScales, localU, templatePreset)
    const orbitAngle = localU * Math.PI * 0.9 - 0.3
    camPosOut.set(5.5 + Math.sin(orbitAngle) * 16.5, 4.2, Math.cos(orbitAngle) * 16.5)
    camTgtOut.set(4.5, 0, 0)
  } else {
    // 6. CTA: collapse into glowing core & pull back to opening frame
    fillCtaFormation(targetPos, targetScales, localU)
    camPosOut.set(
      THREE.MathUtils.lerp(4.5, 0.2, localU),
      THREE.MathUtils.lerp(4.0, 1.4, localU),
      THREE.MathUtils.lerp(17.5, 23.5, localU),
    )
    camTgtOut.set(THREE.MathUtils.lerp(5.2, 1.6, localU), 0, THREE.MathUtils.lerp(0, -1.0, localU))
  }

  return { activeScene, localU, flatGridOpacity, packetSpeedMul, dofActive }
}

// ── Background Perspective Floor Grid ─────────────────────────────────────
function FloorCoordinateGrid({ reducedMotion }: { reducedMotion: boolean }) {
  const gridMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: COLOR_WIRE },
          uAccent: { value: COLOR_HEALTHY_CYAN },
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
            vec2 grid = abs(fract(vUv * 80.0 - 0.5) - 0.5) / fwidth(vUv * 80.0);
            float line = min(grid.x, grid.y);
            float a = 1.0 - min(line, 1.0);
            float dist = length(vUv - 0.5);
            float wave = sin(dist * 55.0 - uTime * 2.0) * 0.5 + 0.5;
            vec3 col = mix(uColor, uAccent, wave * 0.35);
            float fade = smoothstep(0.5, 0.08, dist);
            gl_FragColor = vec4(col, a * fade * 0.35);
          }
        `,
        transparent: true,
        depthWrite: false,
      }),
    [],
  )

  useFrame((_, rawDelta) => {
    if (reducedMotion) return
    gridMat.uniforms.uTime.value += clampFrameDelta(rawDelta)
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6.8, -5]}>
      <planeGeometry args={[400, 400]} />
      <primitive object={gridMat} attach="material" />
    </mesh>
  )
}

// ── Single Continuous Scene Graph (Instanced Nodes + Shared Conduits + Shared Particles) ──
function ContinuousWorldScene({
  progressRef,
  tierConfig,
  reducedMotion,
  onDofChange,
}: {
  progressRef: React.MutableRefObject<number>
  tierConfig: TierConfig
  reducedMotion: boolean
  onDofChange: (active: boolean) => void
}) {
  const { camera, scene, size } = useThree()
  const breakItNodeIdx = useUIStore((s) => s.breakItNodeIdx)
  const activeTemplatePreset = useUIStore((s) => s.activeTemplatePreset)

  useEffect(() => {
    scene.background = COLOR_INK
    scene.fog = new THREE.FogExp2(COLOR_INK, 0.0085)
  }, [scene])

  const particleCount = Math.max(40, Math.round(MAX_WORLD_PARTICLES * tierConfig.particleFraction))

  const coreInstancedRef = useRef<THREE.InstancedMesh>(null)
  const cageInstancedRef = useRef<THREE.InstancedMesh>(null)
  const particleInstancedRef = useRef<THREE.InstancedMesh>(null)
  const packetInstancedRef = useRef<THREE.InstancedMesh>(null)
  const flatPlaneRef = useRef<THREE.Mesh>(null)

  // Persistent mutable buffers (zero per-frame allocations)
  const curNodePos = useRef<THREE.Vector3[]>(
    Array.from({ length: WORLD_NODE_COUNT }, () => new THREE.Vector3(6.5, 0, 0)),
  )
  const targetNodePos = useRef<THREE.Vector3[]>(
    Array.from({ length: WORLD_NODE_COUNT }, () => new THREE.Vector3(6.5, 0, 0)),
  )
  const curScales = useRef<number[]>(Array.from({ length: WORLD_NODE_COUNT }, () => 1))
  const targetScales = useRef<number[]>(Array.from({ length: WORLD_NODE_COUNT }, () => 1))
  const curColors = useRef<THREE.Color[]>(
    Array.from({ length: WORLD_NODE_COUNT }, (_, i) => BASE_NODE_COLORS[i].clone()),
  )
  const targetColors = useRef<THREE.Color[]>(
    Array.from({ length: WORLD_NODE_COUNT }, (_, i) => BASE_NODE_COLORS[i].clone()),
  )

  const curCamPos = useRef(new THREE.Vector3(0.2, 1.4, 23.5))
  const curCamTgt = useRef(new THREE.Vector3(1.6, 0.0, -1.0))
  const targetCamPos = useRef(new THREE.Vector3(0.2, 1.4, 23.5))
  const targetCamTgt = useRef(new THREE.Vector3(1.6, 0.0, -1.0))

  const dummyObj = useRef(new THREE.Object3D())
  const tmpVec = useRef(new THREE.Vector3())
  const tmpEdgeVec = useRef(new THREE.Vector3())
  const tmpForward = useRef(new THREE.Vector3())
  const tmpRight = useRef(new THREE.Vector3())
  const tmpEdgeColor = useRef(new THREE.Color())
  const worldUp = useRef(new THREE.Vector3(0, 1, 0))
  const lastDofActive = useRef(false)
  const initialized = useRef(false)

  // Preallocated conduit geometry (1 draw call via LineSegments)
  const conduitData = useMemo(() => {
    const positions = new Float32Array(CONDUIT_PAIRS.length * 6)
    const colors = new Float32Array(CONDUIT_PAIRS.length * 6)
    const cTmp = new THREE.Color()
    CONDUIT_PAIRS.forEach(([, , hex], idx) => {
      cTmp.set(hex)
      colors[idx * 6 + 0] = cTmp.r
      colors[idx * 6 + 1] = cTmp.g
      colors[idx * 6 + 2] = cTmp.b
      colors[idx * 6 + 3] = cTmp.r
      colors[idx * 6 + 4] = cTmp.g
      colors[idx * 6 + 5] = cTmp.b
    })
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return { geo, positions, colors }
  }, [])

  // Preallocated particle home offsets & speeds
  const particleSeeds = useMemo(() => {
    const seeds = new Float32Array(MAX_WORLD_PARTICLES * 4)
    for (let i = 0; i < MAX_WORLD_PARTICLES; i++) {
      const phi = (i * 137.5 * Math.PI) / 180
      const r = 1.8 + (i % 17) * 0.45
      seeds[i * 4 + 0] = Math.cos(phi) * r
      seeds[i * 4 + 1] = Math.sin(i * 0.73) * 3.5
      seeds[i * 4 + 2] = Math.sin(phi) * r
      seeds[i * 4 + 3] = 0.25 + (i % 7) * 0.08
    }
    return seeds
  }, [])

  const packetPhases = useMemo(
    () => Float32Array.from({ length: CONDUIT_PAIRS.length }, (_, i) => (i * 0.19) % 1),
    [],
  )

  // Preallocated debug structures exposed on window for corridor & morphing checks
  const projectedBuffer = useRef<ProjectedNodeScreenInfo[]>(
    Array.from({ length: WORLD_NODE_COUNT }, (_, i) => ({
      id: `node-${i}`,
      ndcX: 0,
      ndcY: 0,
      screenX: 0,
      screenY: 0,
      radiusPx: 0,
    })),
  )
  const worldDebugState = useRef<WorldDebugState>({
    tier: tierConfig.tier,
    activeScene: 0,
    scrollProgress: 0,
    nodePositions: Array.from({ length: WORLD_NODE_COUNT }, () => [0, 0, 0]),
  })
  const fpsAccum = useRef<{ frames: number; lastStamp: number }>({ frames: 0, lastStamp: 0 })

  useEffect(() => {
    worldDebugState.current.tier = tierConfig.tier
    if (typeof window !== 'undefined') {
      window.__SCHEMATIC_PROJECTED_NODES__ = projectedBuffer.current
      window.__SCHEMATIC_WORLD_STATE__ = worldDebugState.current
    }
  }, [tierConfig.tier])

  useFrame((state, rawDelta) => {
    if (typeof window !== 'undefined' && window.__SCHEMATIC_ENABLE_FPS_DEBUG__) {
      const now = performance.now()
      if (fpsAccum.current.lastStamp === 0) {
        fpsAccum.current.lastStamp = now
      }
      fpsAccum.current.frames += 1
      const elapsed = now - fpsAccum.current.lastStamp
      if (elapsed >= 350) {
        worldDebugState.current.fps = Math.round((fpsAccum.current.frames * 1000) / elapsed * 10) / 10
        fpsAccum.current.frames = 0
        fpsAccum.current.lastStamp = now
      }
    }
    const delta = clampFrameDelta(rawDelta)
    const time = reducedMotion ? 0 : state.clock.elapsedTime
    const p = reducedMotion ? 1.0 : progressRef.current

    const sceneInfo = evaluateSceneState(
      p,
      targetNodePos.current,
      targetScales.current,
      targetColors.current,
      targetCamPos.current,
      targetCamTgt.current,
      breakItNodeIdx,
      activeTemplatePreset,
    )

    if (sceneInfo.dofActive !== lastDofActive.current) {
      lastDofActive.current = sceneInfo.dofActive
      onDofChange(sceneInfo.dofActive)
    }

    const damp = reducedMotion || !initialized.current ? 1.0 : 1 - Math.exp(-7.5 * delta)
    initialized.current = true

    // Update camera smoothly with gentle pointer parallax (reduced on Hero corridor)
    if (!reducedMotion) {
      targetCamPos.current.x += state.pointer.x * 0.8
      targetCamPos.current.y += state.pointer.y * 0.8
    }
    curCamPos.current.lerp(targetCamPos.current, damp)
    curCamTgt.current.lerp(targetCamTgt.current, damp)
    camera.position.copy(curCamPos.current)
    camera.lookAt(curCamTgt.current)
    camera.updateMatrixWorld()

    // Update flat Problem-scene plane visibility
    if (flatPlaneRef.current) {
      const mat = flatPlaneRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = sceneInfo.flatGridOpacity * 0.35
      flatPlaneRef.current.visible = sceneInfo.flatGridOpacity > 0.02
    }

    // Update Instanced Node Cores + Wireframe Cages
    const coreMesh = coreInstancedRef.current
    const cageMesh = cageInstancedRef.current
    const obj = dummyObj.current

    for (let i = 0; i < WORLD_NODE_COUNT; i++) {
      curNodePos.current[i].lerp(targetNodePos.current[i], damp)
      curScales.current[i] = THREE.MathUtils.lerp(curScales.current[i], targetScales.current[i], damp)
      curColors.current[i].lerp(targetColors.current[i], damp)

      const floatY = reducedMotion ? 0 : Math.sin(time * 1.4 + i * 0.9) * 0.14
      const s = curScales.current[i]
      obj.position.set(
        curNodePos.current[i].x,
        curNodePos.current[i].y + floatY,
        curNodePos.current[i].z,
      )
      obj.rotation.set(time * 0.15 + i * 0.3, time * 0.22 + i * 0.5, 0)
      obj.scale.setScalar(s)
      obj.updateMatrix()

      if (coreMesh) {
        coreMesh.setMatrixAt(i, obj.matrix)
        coreMesh.setColorAt(i, curColors.current[i])
      }
      if (cageMesh) {
        obj.scale.setScalar(s * 1.45)
        obj.updateMatrix()
        cageMesh.setMatrixAt(i, obj.matrix)
        cageMesh.setColorAt(i, curColors.current[i])
      }

      // Sync preallocated debug coordinates
      worldDebugState.current.nodePositions[i][0] = obj.position.x
      worldDebugState.current.nodePositions[i][1] = obj.position.y
      worldDebugState.current.nodePositions[i][2] = obj.position.z
    }
    worldDebugState.current.activeScene = sceneInfo.activeScene
    worldDebugState.current.scrollProgress = p

    if (coreMesh) {
      coreMesh.instanceMatrix.needsUpdate = true
      if (coreMesh.instanceColor) coreMesh.instanceColor.needsUpdate = true
    }
    if (cageMesh) {
      cageMesh.instanceMatrix.needsUpdate = true
      if (cageMesh.instanceColor) cageMesh.instanceColor.needsUpdate = true
    }

    // Update Shared Conduits + Data Packets
    const posArr = conduitData.positions
    const colArr = conduitData.colors
    const pktMesh = packetInstancedRef.current
    const isBreakRipple = sceneInfo.activeScene === 3 && sceneInfo.localU > 0.15 && sceneInfo.localU < 0.72

    for (let e = 0; e < CONDUIT_PAIRS.length; e++) {
      const [aIdx, bIdx, hex] = CONDUIT_PAIRS[e]
      const a = curNodePos.current[aIdx]
      const b = curNodePos.current[bIdx]

      posArr[e * 6 + 0] = a.x
      posArr[e * 6 + 1] = a.y
      posArr[e * 6 + 2] = a.z
      posArr[e * 6 + 3] = b.x
      posArr[e * 6 + 4] = b.y
      posArr[e * 6 + 5] = b.z

      if (isBreakRipple && (aIdx === breakItNodeIdx || bIdx === breakItNodeIdx)) {
        colArr[e * 6 + 0] = COLOR_FAIL_RED.r
        colArr[e * 6 + 1] = COLOR_FAIL_RED.g
        colArr[e * 6 + 2] = COLOR_FAIL_RED.b
        colArr[e * 6 + 3] = COLOR_FAIL_RED.r
        colArr[e * 6 + 4] = COLOR_FAIL_RED.g
        colArr[e * 6 + 5] = COLOR_FAIL_RED.b
      } else {
        tmpEdgeColor.current.set(hex)
        colArr[e * 6 + 0] = tmpEdgeColor.current.r
        colArr[e * 6 + 1] = tmpEdgeColor.current.g
        colArr[e * 6 + 2] = tmpEdgeColor.current.b
        colArr[e * 6 + 3] = tmpEdgeColor.current.r
        colArr[e * 6 + 4] = tmpEdgeColor.current.g
        colArr[e * 6 + 5] = tmpEdgeColor.current.b
      }

      if (pktMesh) {
        if (!reducedMotion) {
          packetPhases[e] = (packetPhases[e] + delta * 0.35 * sceneInfo.packetSpeedMul) % 1
        }
        tmpVec.current.lerpVectors(a, b, packetPhases[e])
        obj.position.copy(tmpVec.current)
        obj.rotation.set(0, 0, 0)
        const visScale = curScales.current[aIdx] > 0.25 && curScales.current[bIdx] > 0.25 ? 1 : 0.001
        obj.scale.setScalar(visScale)
        obj.updateMatrix()
        pktMesh.setMatrixAt(e, obj.matrix)
      }
    }
    conduitData.geo.attributes.position.needsUpdate = true
    conduitData.geo.attributes.color.needsUpdate = true
    if (pktMesh) pktMesh.instanceMatrix.needsUpdate = true

    // Update Shared Particle InstancedMesh (1 draw call)
    const ptMesh = particleInstancedRef.current
    if (ptMesh) {
      const converge =
        sceneInfo.activeScene === 0
          ? 1 - smoothstep(0.15, 0.85, sceneInfo.localU)
          : sceneInfo.activeScene === 5
          ? smoothstep(0.15, 0.9, sceneInfo.localU)
          : 0.15
      const explodeBurst = sceneInfo.activeScene === 3 ? smoothstep(0.12, 0.45, sceneInfo.localU) * (1 - smoothstep(0.65, 0.95, sceneInfo.localU)) : 0

      for (let i = 0; i < particleCount; i++) {
        const sx = particleSeeds[i * 4 + 0]
        const sy = particleSeeds[i * 4 + 1]
        const sz = particleSeeds[i * 4 + 2]
        const spd = particleSeeds[i * 4 + 3]
        const orbit = time * spd
        const host = curNodePos.current[i % WORLD_NODE_COUNT]

        const swirlX = Math.cos(orbit) * sx * (1.2 - converge * 0.85 + explodeBurst * 0.9)
        const swirlY = sy * (1.1 - converge * 0.8) + Math.sin(time + i) * 0.3
        const swirlZ = Math.sin(orbit) * sz * (1.2 - converge * 0.85 + explodeBurst * 0.9)

        obj.position.set(host.x + swirlX, host.y + swirlY, host.z + swirlZ)
        obj.rotation.set(orbit, orbit * 0.5, 0)
        obj.scale.setScalar(0.08 + converge * 0.04)
        obj.updateMatrix()
        ptMesh.setMatrixAt(i, obj.matrix)
      }
      ptMesh.instanceMatrix.needsUpdate = true
    }

    // Update projected screen positions for corridor assertions
    tmpForward.current.subVectors(curCamTgt.current, camera.position).normalize()
    tmpRight.current.crossVectors(tmpForward.current, worldUp.current)
    if (tmpRight.current.lengthSq() < 1e-6) tmpRight.current.set(1, 0, 0)
    else tmpRight.current.normalize()

    const buf = projectedBuffer.current
    for (let i = 0; i < WORLD_NODE_COUNT; i++) {
      const wp = curNodePos.current[i]
      const rad = curScales.current[i] * 1.45
      tmpVec.current.copy(wp).project(camera)
      tmpEdgeVec.current.copy(wp).addScaledVector(tmpRight.current, rad).project(camera)

      const sx = (tmpVec.current.x * 0.5 + 0.5) * size.width
      const sy = (-tmpVec.current.y * 0.5 + 0.5) * size.height
      const esx = (tmpEdgeVec.current.x * 0.5 + 0.5) * size.width

      buf[i].ndcX = tmpVec.current.x
      buf[i].ndcY = tmpVec.current.y
      buf[i].screenX = sx
      buf[i].screenY = sy
      buf[i].radiusPx = rad > 0.25 ? Math.abs(esx - sx) : 0
    }
  })

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[12, 22, 16]} intensity={1.3} color={COLOR_CHALK} />
      <pointLight position={[6.5, 8, 12]} intensity={2.2} color={COLOR_HEALTHY_CYAN} />

      {/* Local procedural IBL Environment for metallic specular response (zero external network fetches) */}
      <Environment resolution={64} frames={1}>
        <Lightformer form="ring" intensity={2.2} color="#4CB8C4" position={[8, 6, 6]} scale={10} />
        <Lightformer form="rect" intensity={1.5} color="#A67C3D" position={[-10, 4, -6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#C9D6E3" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
      </Environment>

      {/* Tiered Contact Shadows on High GPU Tier */}
      {tierConfig.shadows === 'contact' && (
        <ContactShadows frames={1} resolution={256} position={[5, -6.7, 0]} opacity={0.45} scale={38} blur={2.4} far={18} color="#020810" />
      )}

      <FloorCoordinateGrid reducedMotion={reducedMotion} />

      {/* Flat 2D Plane revealed during Scene 2 ("The problem") */}
      <mesh ref={flatPlaneRef} position={[3.0, 0, 0]} visible={false}>
        <planeGeometry args={[18, 8, 8, 4]} />
        <meshBasicMaterial color="#4CB8C4" wireframe transparent opacity={0} />
      </mesh>

      {/* Instanced Solid Node Cores (1 draw call) */}
      <instancedMesh ref={coreInstancedRef} args={[undefined, undefined, WORLD_NODE_COUNT]}>
        <sphereGeometry args={[0.7, 24, 24]} />
        <meshStandardMaterial roughness={0.18} metalness={0.85} emissive="#1c3b52" emissiveIntensity={0.85} />
      </instancedMesh>

      {/* Instanced Holographic Wireframe Shells (1 draw call) */}
      <instancedMesh ref={cageInstancedRef} args={[undefined, undefined, WORLD_NODE_COUNT]}>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshBasicMaterial wireframe transparent opacity={0.55} />
      </instancedMesh>

      {/* Shared Dynamic Conduits (1 draw call) */}
      <lineSegments geometry={conduitData.geo}>
        <lineBasicMaterial vertexColors transparent opacity={0.75} />
      </lineSegments>

      {/* Instanced Latency Data Packets (1 draw call) */}
      <instancedMesh ref={packetInstancedRef} args={[undefined, undefined, CONDUIT_PAIRS.length]}>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial color="#4CB8C4" emissive="#4CB8C4" emissiveIntensity={2.2} roughness={0.1} />
      </instancedMesh>

      {/* Single Shared Particle Buffer via InstancedMesh (1 draw call, tiered count) */}
      <instancedMesh ref={particleInstancedRef} args={[undefined, undefined, particleCount]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#C9D6E3" transparent opacity={0.5} />
      </instancedMesh>
    </>
  )
}

function useWorldViewportActive(containerRef: RefObject<HTMLDivElement | null>): boolean {
  const [active, setActive] = useState(true)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries[0]?.isIntersecting ?? true
        setActive(isVisible && document.visibilityState === 'visible')
      },
      { threshold: 0.05 },
    )

    const onVis = () => setActive(document.visibilityState === 'visible')
    observer.observe(el)
    document.addEventListener('visibilitychange', onVis)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [containerRef])

  return active
}

export interface WorldProps {
  onReady?: () => void
}

export interface WorldHandle {
  progress: React.MutableRefObject<number>
}

const World = forwardRef<WorldHandle, WorldProps>(({ onReady }, ref) => {
  const progressRef = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const tierOverride = useUIStore((s) => s.tierOverride)
  const active = useWorldViewportActive(containerRef)
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)
  const [dofActive, setDofActive] = useState(false)

  useImperativeHandle(ref, () => ({ progress: progressRef }))

  const tier = useMemo(
    () => detectPerformanceTier({ isMobile, reducedMotion, override: tierOverride }),
    [isMobile, reducedMotion, tierOverride],
  )
  const tierConfig = TIER_CONFIGS[tier]

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768)
      ScrollTrigger.refresh()
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    if (reducedMotion) {
      progressRef.current = 1.0
      setEngineProgress(1.0)
      return
    }

    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2,
        onUpdate: (self) => {
          progressRef.current = self.progress
          setEngineProgress(self.progress)
        },
      })
    })

    let cancelled = false
    const onSettled = () => {
      if (!cancelled) ScrollTrigger.refresh()
    }
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(onSettled).catch(() => undefined)
    }
    window.addEventListener('load', onSettled)

    return () => {
      cancelled = true
      window.removeEventListener('load', onSettled)
      // Revert only the ScrollTrigger owned by this context; never clear triggers globally
      context.revert()
    }
  }, [reducedMotion])

  return (
    <div ref={containerRef} className="fixed inset-0 z-0" data-testid="schematic-engine-canvas">
      <Canvas
        camera={{ fov: 52, near: 0.1, far: 500, position: [0.2, 1.4, 23.5] }}
        dpr={tierConfig.dpr}
        frameloop={reducedMotion ? 'demand' : active ? 'always' : 'demand'}
        resize={{ scroll: false, debounce: { resize: 120, scroll: 40 } }}
        gl={{ antialias: tierConfig.antialias, alpha: false, powerPreference: 'high-performance' }}
        onCreated={() => onReady?.()}
      >
        <ContinuousWorldScene
          progressRef={progressRef}
          tierConfig={tierConfig}
          reducedMotion={reducedMotion}
          onDofChange={setDofActive}
        />

        {tierConfig.bloom && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.65} />
            <Vignette eskil={false} offset={0.2} darkness={0.45} />
            <DepthOfField
              focusDistance={0.015}
              focalLength={0.02}
              bokehScale={dofActive ? 1.8 : 0}
            />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  )
})

World.displayName = 'World'
export default World
