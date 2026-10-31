import { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Canvas, useFrame } from '@react-three/fiber'
import { Line, OrbitControls, Html } from '@react-three/drei'
import * as THREE from 'three'
import api from '../lib/api'
import { useUIStore } from '../stores/uiStore'
import type { Scene, TemplateType, HealthScore, Project } from '../lib/types'
import {
  generateStarterStages,
  inferTechnicalDescription,
  inferPresenterNotes,
  inferTopologyTemplate,
  parseSpecToStages,
  applyAutoFixPatch,
  type InferredConnection,
} from '../lib/builderAutomation'
import {
  computeSugiyamaLayout3D,
  getProtocolColor,
  getPacketSpeedFromLatency,
  isAsyncQueueProtocol,
} from '../lib/graphLayout3D'
import useReducedMotion from '../hooks/useReducedMotion'
import { compileNaturalLanguageToSystem } from '../lib/nlCompiler'
import StatusBadge from '../components/StatusBadge'
import InlinePulse from '../components/Spinner'
import HealthScoreBadge from '../components/HealthScoreBadge'
import DraftFromDocsModal from '../components/DraftFromDocsModal'
import PublishChecklistModal from '../components/PublishChecklistModal'
import VersionHistoryDrawer from '../components/VersionHistoryDrawer'
import CanvasErrorBoundary from '../components/CanvasErrorBoundary'
import ExportModal from '../components/ExportModal'
import AISceneGeneratorModal from '../components/AISceneGeneratorModal'
import ChaosControlDeck, { type ChaosState } from '../components/ChaosControlDeck'
import AICopilotDrawer from '../components/AICopilotDrawer'
import { useSceneCollaboration } from '../hooks/useSceneCollaboration'
import { CursorLayer } from '../components/CursorLayer'

const TEMPLATES: TemplateType[] = [
  'linear_pipeline',
  'hub_spoke',
  'warehouse_grid',
  'branching',
  'event_driven_mesh',
  'cqrs_event_sourcing',
  'microservices_dag',
  'serverless_edge',
]

const stageSchema = z.object({
  title: z.string().min(1, 'Required'),
  description: z.string(),
  color: z.string(),
  presenter_notes: z.string().optional(),
  narration_asset_id: z.string().nullable().optional(),
})
const sceneSchema = z.object({
  stages: z.array(stageSchema).min(1, 'Add at least one stage'),
})
type FormData = z.infer<typeof sceneSchema>

function StageNodeMesh({
  pos,
  stageIndex,
  title,
  isActive,
  isFailed,
  isHighlighted,
  color,
  onClick,
}: {
  pos: [number, number, number]
  stageIndex: number
  title: string
  isActive: boolean
  isFailed: boolean
  isHighlighted?: boolean
  color: string
  onClick: () => void
}) {
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * (isActive || isHighlighted ? 0.8 : 0.2)
    }
  })

  const nodeColor = isFailed || isHighlighted ? '#D9415D' : isActive ? '#4CB8C4' : color || '#C9D6E3'

  return (
    <group position={pos} onClick={onClick}>
      {/* Outer Rotating Wireframe Cage */}
      <mesh ref={meshRef}>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshBasicMaterial color={nodeColor} wireframe transparent opacity={isActive || isHighlighted ? 0.95 : 0.4} />
      </mesh>

      {/* Inner Glowing Core */}
      <mesh>
        <boxGeometry args={[0.42, 0.42, 0.42]} />
        <meshStandardMaterial
          color={nodeColor}
          emissive={nodeColor}
          emissiveIntensity={isHighlighted ? 1.5 : isActive ? 0.8 : 0.2}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Floating 3D HTML Billboard Label */}
      <Html position={[0, 0.75, 0]} center distanceFactor={10}>
        <div
          className={`pointer-events-none px-2.5 py-1 rounded border whitespace-nowrap transition-all duration-300 ${
            isHighlighted
              ? 'bg-red-950/90 border-red-500 text-red-300 shadow-[0_0_20px_rgba(217,65,93,0.8)] animate-pulse'
              : isActive
              ? 'bg-blueprint-ink/90 border-signal-cyan text-signal-cyan shadow-[0_0_15px_rgba(76,184,196,0.5)]'
              : 'bg-blueprint-ink/75 border-chalk-line/20 text-chalk-line/80'
          }`}
        >
          <div className="font-mono text-[9px] uppercase tracking-widest text-brass font-bold">
            STAGE 0{stageIndex + 1}
          </div>
          <div className="font-display text-[11px] font-semibold text-chalk-line truncate max-w-[120px]">
            {title || `Stage ${stageIndex + 1}`}
          </div>
          {isHighlighted && (
            <div className="font-mono text-[8px] uppercase tracking-wider text-red-400 font-bold">
              ⚠️ AI RADAR ALERT
            </div>
          )}
          {isFailed && (
            <div className="font-mono text-[8px] uppercase tracking-wider text-oxide-red font-bold animate-pulse">
              ⚡ OUTAGE SIMULATED
            </div>
          )}
        </div>
      </Html>
    </group>
  )
}


function ConnectionPacket({
  p1,
  p2,
  color,
  speed,
  reducedMotion,
}: {
  p1: [number, number, number]
  p2: [number, number, number]
  color: string
  speed: number
  reducedMotion: boolean
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const progressRef = useRef(0)
  const curve = useMemo(() => new THREE.LineCurve3(new THREE.Vector3(...p1), new THREE.Vector3(...p2)), [p1, p2])

  useFrame((_, delta) => {
    if (!meshRef.current || reducedMotion) return
    progressRef.current = (progressRef.current + delta * speed) % 1
    meshRef.current.position.copy(curve.getPoint(progressRef.current))
  })

  return (
    <mesh ref={meshRef} position={curve.getPoint(reducedMotion ? 0.5 : 0)}>
      <sphereGeometry args={[0.12, 10, 10]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.5} />
    </mesh>
  )
}

function LivePreview({
  stageCount,
  activeIdx,
  stages,
  chaosState,
  selectedTemplate,
  highlightedNodeIds,
  connections,
  onSelectStage,
}: {
  stageCount: number
  activeIdx: number
  stages: { id?: string; title: string; color?: string }[]
  chaosState: ChaosState
  selectedTemplate: TemplateType
  highlightedNodeIds?: string[]
  connections?: InferredConnection[]
  onSelectStage: (idx: number) => void
}) {
  const reducedMotion = useReducedMotion()

  // Sugiyama 3D Layout calculation when template is DAG or when connections exist
  const sugiyamaPositions = useMemo(() => {
    if (selectedTemplate !== 'microservices_dag' && (!connections || connections.length === 0)) {
      return null
    }
    const gNodes = stages.map((s, idx) => ({
      id: s.id || `stage_${idx}`,
      label: s.title || `Stage ${idx + 1}`,
      type: idx === 0 ? 'client' : idx === stages.length - 1 ? 'database' : 'service',
    }))
    const gEdges = (connections && connections.length > 0 ? connections : []).map((c, idx) => ({
      from: typeof c.from === 'string' ? c.from : (stages[c.from]?.id || `stage_${c.from}`),
      to: typeof c.to === 'string' ? c.to : (stages[c.to]?.id || `stage_${c.to}`),
      protocol: c.protocol || 'HTTPS',
    }))
    const res = computeSugiyamaLayout3D(gNodes, gEdges, {
      layerSpacing: 3.4,
      rankSpacing: 2.2,
      depthSpan: 2.0,
      primaryAxis: 'x',
    })
    return res.nodePositions
  }, [stages, connections, selectedTemplate])
  const positions = useMemo(() => {
    const count = Math.max(stageCount, 1)
    if (sugiyamaPositions) {
      return Array.from({ length: count }, (_, idx): [number, number, number] => {
        const id = stages[idx]?.id || `stage_${idx}`
        return sugiyamaPositions.get(id) || [idx * 2.4 - ((count - 1) * 2.4) / 2, 0, 0]
      })
    }
    if (selectedTemplate === 'hub_spoke') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i === 0) return [0, 0, 0]
        const angle = ((i - 1) / Math.max(1, count - 1)) * Math.PI * 2
        const r = 3.2
        return [r * Math.cos(angle), 0, r * Math.sin(angle)]
      })
    }
    if (selectedTemplate === 'warehouse_grid') {
      const cols = Math.ceil(Math.sqrt(count))
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        const r = Math.floor(i / cols)
        const c = i % cols
        return [(c - cols / 2) * 2.5, 0, (r - cols / 2) * 2.5]
      })
    }
    if (selectedTemplate === 'event_driven_mesh') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i === 0) return [-3.5, 0, -1]
        if (i === 1) return [-3.5, 0, 1]
        if (i === 2) return [0, 0, 0]
        if (i === 3) return [3.5, 0, -1.2]
        if (i === 4) return [3.5, 0, 1.2]
        return [0, 0, 2.5]
      })
    }
    if (selectedTemplate === 'cqrs_event_sourcing') {
      const half = Math.ceil(count / 2)
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i < half) return [(i - half / 2) * 3, 0, -1.8]
        return [((count - 1 - i) - half / 2) * 3, 0, 1.8]
      })
    }
    if (selectedTemplate === 'microservices_dag') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        const col = Math.floor(i / 2)
        const row = i % 2 === 0 ? 1.2 : -1.2
        return [(col - 1.5) * 3, 0, row]
      })
    }
    if (selectedTemplate === 'serverless_edge') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i === 0) return [-4, 0, 0]
        if (i === count - 1) return [4, 0, 0]
        const angle = ((i - 1) / Math.max(1, count - 2) - 0.5) * Math.PI * 0.8
        return [0, 0, Math.sin(angle) * 2.5]
      })
    }
    if (selectedTemplate === 'branching' || selectedTemplate === 'branching_decision') {
      return Array.from({ length: count }, (_, i): [number, number, number] => {
        if (i === 0) return [-4, 0, 0]
        const b = i - 1
        const x = -1.5 + Math.floor(b / 2) * 2.8
        const z = b % 2 === 0 ? 1.8 : -1.8
        return [x, 0, z]
      })
    }
    // Default linear pipeline
    const spacing = 2.4
    return Array.from({ length: count }, (_, index): [number, number, number] => [
      index * spacing - ((count - 1) * spacing) / 2,
      0,
      0,
    ])
  }, [stageCount, selectedTemplate])

  // Infer connections when none are passed: 0 -> 1 -> 2 -> ... -> N-1
  const effectiveConnections = useMemo(() => {
    if (connections && connections.length > 0) {
      return connections.map((c) => {
        let fromIdx = typeof c.from === 'number' ? c.from : stages.findIndex((s) => s.id === c.from || s.title === c.from)
        let toIdx = typeof c.to === 'number' ? c.to : stages.findIndex((s) => s.id === c.to || s.title === c.to)
        if (fromIdx < 0) fromIdx = 0
        if (toIdx < 0) toIdx = Math.min(1, stageCount - 1)
        return { fromIdx, toIdx, protocol: c.protocol, latencyMs: c.latencyMs }
      })
    }
    return Array.from({ length: Math.max(0, stageCount - 1) }, (_, i) => ({
      fromIdx: i,
      toIdx: i + 1,
      protocol: undefined as string | undefined,
      latencyMs: undefined as number | undefined,
    }))
  }, [connections, stageCount, stages])

  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 2, 7], fov: 48 }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 10]} intensity={1.2} />
      <pointLight position={[-10, -10, -10]} intensity={0.4} color="#4CB8C4" />

      {/* Grid Floor */}
      <gridHelper args={[30, 30, '#4CB8C4', '#1A334E']} position={[0, -1.2, 0]} />

      {/* Interactive Orbit Controls */}
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        maxPolarAngle={Math.PI / 2 + 0.05}
        minDistance={3}
        maxDistance={20}
      />

      {/* Nodes */}
      {positions.map((pos, i) => {
        const isFailed = chaosState.nodeFailed && i === activeIdx
        const stageId = stages[i]?.id || `stage_${i}`
        const isHighlighted = highlightedNodeIds?.includes(stageId) || highlightedNodeIds?.includes(stages[i]?.title)
        return (
          <StageNodeMesh
            key={i}
            pos={pos}
            stageIndex={i}
            title={stages[i]?.title || `Stage ${i + 1}`}
            isActive={i === activeIdx}
            isFailed={isFailed}
            isHighlighted={isHighlighted}
            color={stages[i]?.color || '#4CB8C4'}
            onClick={() => onSelectStage(i)}
          />
        )
      })}

      {/* Animated Conduit Lines with Protocol Colors, Packets & Async Queue Rings */}
      {effectiveConnections.map((conn, i) => {
        const p1 = positions[conn.fromIdx]
        const p2 = positions[conn.toIdx]
        if (!p1 || !p2) return null
        const isHighTraffic = chaosState.trafficRps > 5000
        const protocolColor = conn.protocol ? getProtocolColor(conn.protocol) : (isHighTraffic ? '#C99A52' : '#4CB8C4')
        const speed = getPacketSpeedFromLatency(conn.latencyMs, conn.protocol)
        const isAsyncQueue = isAsyncQueueProtocol(conn.protocol)
        const mid: [number, number, number] = [
          (p1[0] + p2[0]) / 2,
          (p1[1] + p2[1]) / 2 + 0.1,
          (p1[2] + p2[2]) / 2,
        ]

        return (
          <group key={`conn-${i}-${conn.fromIdx}-${conn.toIdx}`}>
            <Line
              points={[p1, p2]}
              color={protocolColor}
              lineWidth={isHighTraffic ? 2.5 : 1.5}
              transparent
              opacity={0.8}
            />
            {/* Packet Traveling Along Edge */}
            <ConnectionPacket
              p1={p1}
              p2={p2}
              color={protocolColor}
              speed={speed}
              reducedMotion={reducedMotion}
            />
            {/* Async Queue Indicator Ring */}
            {isAsyncQueue && (
              <mesh position={mid} rotation={[Math.PI / 4, 0, 0]}>
                <torusGeometry args={[0.35, 0.04, 8, 20]} />
                <meshStandardMaterial color="#D97706" emissive="#D97706" emissiveIntensity={2} />
              </mesh>
            )}
          </group>
        )
      })}
    </Canvas>
  )
}

export default function SceneBuilder() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [activeIdx, setActiveIdx] = useState(0)
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('linear_pipeline')

  // Chaos & Traffic Simulation Deck State
  const [showChaosDeck, setShowChaosDeck] = useState(false)
  const [chaosState, setChaosState] = useState<ChaosState>({
    trafficRps: 1250,
    injectedLatencyMs: 15,
    nodeFailed: false,
  })

  // AI Copilot & Risk Radar Drawer State
  const [showCopilotDrawer, setShowCopilotDrawer] = useState(false)
  const [highlightedNodes, setHighlightedNodes] = useState<string[]>([])

  // Modals state
  const [showDocsModal, setShowDocsModal] = useState(false)
  const [showPublishModal, setShowPublishModal] = useState(false)
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showAIModal, setShowAIModal] = useState(false)

  // Real-time collaboration hook
  const { collaborators, collaboratorCount, sendCursor } = useSceneCollaboration(id || 'editor')

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      sendCursor(e.clientX, e.clientY, 0)
    },
    [sendCursor]
  )

  const showToast = useUIStore((s) => s.showToast)

  const { data: scene, isLoading, isError, error } = useQuery<Scene>({
    queryKey: ['scene', id],
    queryFn: async () => {
      const res = await api.get(`/projects/${id}/scenes`)
      const list = res.data
      return Array.isArray(list) ? list[0] : list
    },
    enabled: !!id,
    retry: (failureCount, err: any) => {
      if (err?.response?.status === 404 || err?.status === 404) return false
      return failureCount < 1
    },
  })

  useEffect(() => {
    if (isError && error) {
      const status = (error as any)?.response?.status || (error as any)?.status
      if (status === 404) {
        showToast('Project not found', 'error')
        navigate('/dashboard', { replace: true })
      }
    }
  }, [isError, error, navigate, showToast])

  const { data: healthData, isLoading: isHealthLoading } = useQuery<HealthScore>({
    queryKey: ['scene-health', scene?.id],
    queryFn: () => api.get(`/scenes/${scene?.id}/health`).then((r) => r.data),
    enabled: !!scene?.id,
  })

  const { data: project } = useQuery<Project>({
    queryKey: ['project', id],
    queryFn: () => api.get(`/projects/${id}`).then((r) => r.data),
    enabled: !!id,
  })

  // One-Box Architecture Automation State
  const [customConnections, setCustomConnections] = useState<InferredConnection[]>([])
  const [oneBoxPrompt, setOneBoxPrompt] = useState('')
  const [oneBoxMode, setOneBoxMode] = useState<'prompt' | 'url_spec'>('prompt')
  const [isOneBoxGenerating, setIsOneBoxGenerating] = useState(false)

  const {
    register,
    control,
    watch,
    reset,
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(sceneSchema),
    defaultValues: {
      stages: generateStarterStages('System Architecture', 'Production Service Flow'),
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'stages' })
  const watchedStages = watch('stages')

  // Auto-seed on create / empty scene so canvas is never blank
  const hasPopulatedRef = useRef(false)
  useEffect(() => {
    if (hasPopulatedRef.current) return
    if (scene) {
      const existing =
        scene.stages && scene.stages.length > 0
          ? scene.stages.map((s: any) => ({
              title: s.title || 'Stage',
              description: s.description || '',
              color: s.color || '#4CB8C4',
              presenter_notes: s.presenter_notes || '',
              narration_asset_id: s.narration_asset_id || null,
            }))
          : scene.config_json?.stages && scene.config_json.stages.length > 0
          ? scene.config_json.stages.map((s: any) => ({
              title: s.title || 'Stage',
              description: s.description || '',
              color: s.color || '#4CB8C4',
              presenter_notes: s.presenter_notes || '',
              narration_asset_id: null,
            }))
          : null

      if (existing && existing.length > 0) {
        reset({ stages: existing })
        hasPopulatedRef.current = true
        return
      }
    }

    if (project || scene) {
      const starter = generateStarterStages(
        project?.name || scene?.title || 'System Architecture',
        project?.description || ''
      )
      reset({ stages: starter })
      if (project?.name || !id) {
        hasPopulatedRef.current = true
      }
    }
  }, [scene, project, reset])

  // One-Box One-Shot Generation Pipeline
  const handleOneBoxGenerate = async () => {
    const input = oneBoxPrompt.trim()
    if (!input) return
    setIsOneBoxGenerating(true)
    try {
      if (oneBoxMode === 'url_spec') {
        if (input.startsWith('http://') || input.startsWith('https://')) {
          try {
            const res = await api.get(input)
            const raw = typeof res.data === 'string' ? res.data : JSON.stringify(res.data)
            const parsed = parseSpecToStages(raw)
            reset({ stages: parsed.stages })
            setSelectedTemplate(parsed.template)
            setActiveIdx(0)
            showToast(`✦ Generated ${parsed.stages.length} stages from OpenAPI spec`, 'success')
            setIsOneBoxGenerating(false)
            return
          } catch {
            const parsed = parseSpecToStages(input)
            reset({ stages: parsed.stages })
            setSelectedTemplate(parsed.template)
            setActiveIdx(0)
            showToast(`✦ Generated ${parsed.stages.length} stages from spec URL`, 'success')
            setIsOneBoxGenerating(false)
            return
          }
        } else {
          const parsed = parseSpecToStages(input)
          reset({ stages: parsed.stages })
          setSelectedTemplate(parsed.template)
          setActiveIdx(0)
          showToast(`✦ Generated ${parsed.stages.length} stages from spec`, 'success')
          setIsOneBoxGenerating(false)
          return
        }
      }

      // Prompt mode: Infer template & generate
      const template = inferTopologyTemplate(input)
      setSelectedTemplate(template)

      try {
        const res = await api.post<{ scene_config: any }>('/ai/generate-scene', {
          prompt: input,
          project_id: id,
        })
        const config = res.data?.scene_config
        if (config?.stages && config.stages.length > 0) {
          const newStages = config.stages.map((s: any, idx: number) => ({
            title: s.title || `Stage ${idx + 1}`,
            description: s.description || inferTechnicalDescription(s.title || '', idx, config.stages.length),
            color: idx === 0 ? '#4CB8C4' : idx % 2 === 1 ? '#C99A52' : '#6E8B5C',
            presenter_notes: inferPresenterNotes(s.title || ''),
          }))
          reset({ stages: newStages })
          if (config.edges && config.edges.length > 0) {
            setCustomConnections(config.edges.map((e: any) => ({ from: e.from_node, to: e.to_node })))
          }
          setActiveIdx(0)
          showToast(`✦ Generated ${newStages.length} stages and layout in one shot!`, 'success')
          setIsOneBoxGenerating(false)
          return
        }
      } catch {
        // Offline / preview heuristic fallback
        const compiled = compileNaturalLanguageToSystem(input, project?.name || 'Architecture')
        const stagesFromNodes = compiled.model.nodes.slice(0, 5).map((node, i) => ({
          title: node.label,
          description: node.description || inferTechnicalDescription(node.label, i, 5),
          color: node.criticality === 'high' ? '#D9415D' : '#4CB8C4',
          presenter_notes: `Criticality: ${node.criticality}. Team: ${node.team || 'Core Platform'}.`,
        }))
        const finalStages = stagesFromNodes.length > 0 ? stagesFromNodes : generateStarterStages(input)
        reset({ stages: finalStages })
        if (compiled.model.edges && compiled.model.edges.length > 0) {
          setCustomConnections(compiled.model.edges.map((e) => ({ from: e.source, to: e.target })))
        }
        setActiveIdx(0)
        showToast(`✦ Generated ${finalStages.length} stages and layout in one shot!`, 'success')
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to generate scene', 'error')
    } finally {
      setIsOneBoxGenerating(false)
    }
  }

  // Auto-describe: fills empty titles/descriptions with technical specifications
  const handleAutoDescribe = () => {
    const current = watch('stages') || []
    let filled = 0
    const updated = current.map((stg, i) => {
      let title = stg.title?.trim()
      let desc = stg.description?.trim()
      let notes = stg.presenter_notes?.trim()

      if (!title || title.toLowerCase().startsWith('stage ')) {
        const titles = [
          'Ingress & Traffic Gateway',
          'Core Compute Swarm',
          'Distributed Caching Layer',
          'Persistent Database Store',
          'Telemetry & Analytics Sink',
        ]
        title = titles[i % titles.length]
        filled++
      }

      if (!desc) {
        desc = inferTechnicalDescription(title, i, current.length)
        filled++
      }

      if (!notes) {
        notes = inferPresenterNotes(title)
        filled++
      }

      return {
        ...stg,
        title,
        description: desc,
        presenter_notes: notes,
      }
    })

    reset({ stages: updated })
    showToast(`✦ Auto-described ${filled > 0 ? filled : 'all'} stages with technical specifications`, 'success')
  }

  // Apply AI Copilot Recommendation Patch
  const handleApplyAIPatch = (patch: any, rec: any) => {
    const current = watch('stages') || []
    const { stages: nextStages, description } = applyAutoFixPatch(current, patch, rec)
    reset({ stages: nextStages })
    showToast(`⚡ Applied AI Fix: ${description}`, 'success')
  }

  const [uploadingAudioIdx, setUploadingAudioIdx] = useState<number | null>(null)

  const handleAudioUpload = async (idx: number, file?: File) => {
    if (!file || !id) return
    setUploadingAudioIdx(idx)
    try {
      const res = await api.post(`/projects/${id}/assets/upload-url`, {
        filename: file.name,
        type: 'audio',
      })
      const { upload_url, asset_id } = res.data

      await api.put(upload_url, file, {
        headers: { 'Content-Type': file.type || 'audio/mpeg' },
      })

      await api.post(`/assets/${asset_id}/confirm`)

      setValue(`stages.${idx}.narration_asset_id`, asset_id)
      showToast(`Narration audio attached to Stage 0${idx + 1}`, 'success')
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to upload narration audio', 'error')
    } finally {
      setUploadingAudioIdx(null)
    }
  }

  const publish = useMutation({
    mutationFn: (sceneId: string) => api.post(`/scenes/${sceneId}/publish`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['scene', id] })
      qc.invalidateQueries({ queryKey: ['scene-health', scene?.id] })
      setShowPublishModal(false)
    },
  })

  const handleAcceptDocsStages = (newStages: { title: string; description: string }[]) => {
    newStages.forEach((s) => {
      append({ title: s.title, description: s.description, color: '#4CB8C4', presenter_notes: '' })
    })
  }

  if (isError && ((error as any)?.response?.status === 404 || (error as any)?.status === 404)) {
    return (
      <div className="min-h-screen bg-blueprint-ink flex items-center justify-center">
        <p className="font-mono text-xs uppercase tracking-widest text-chalk-line/60">
          Project not found. Redirecting to dashboard…
        </p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-blueprint-ink flex items-center justify-center">
        <InlinePulse rows={5} />
      </div>
    )
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      className="min-h-screen bg-[#07121E] text-chalk-line flex flex-col relative select-none"
    >
      {/* Collaboration Live Cursor Layer */}
      <CursorLayer collaborators={collaborators} />

      {/* Top bar — Unified Dark Engineering Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3 border-b border-chalk-line/15 bg-[#081524]/95">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 group focus:outline-none"
          >
            <span className="font-heading text-lg font-black tracking-widest text-brass group-hover:text-polished-brass transition-colors">
              SCHEMATIC
            </span>
            <span className="font-mono text-[10px] text-signal-cyan/80 bg-signal-cyan/10 border border-signal-cyan/25 px-2 py-0.5 rounded uppercase tracking-widest font-semibold">
              STUDIO
            </span>
          </button>

          {collaboratorCount > 1 && (
            <span className="flex items-center gap-1.5 rounded bg-signal-cyan/10 border border-signal-cyan/30 px-2 py-0.5 font-mono text-[10px] text-signal-cyan uppercase tracking-widest font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
              {collaboratorCount} Live
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setShowCopilotDrawer(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1.5 bg-signal-cyan/15 border border-signal-cyan/50 text-signal-cyan rounded hover:bg-signal-cyan hover:text-blueprint-ink transition-all font-bold shadow-[0_0_15px_rgba(76,184,196,0.25)] flex items-center gap-1.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-signal-cyan animate-pulse" />
            ✦ AI Copilot & Radar
          </button>
          <button
            type="button"
            onClick={() => setShowAIModal(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1.5 bg-brass/15 border border-brass/50 text-brass rounded hover:bg-brass hover:text-blueprint-ink transition-all font-bold shadow-[0_0_15px_rgba(166,124,61,0.2)]"
          >
            ✦ AI Generator
          </button>
          <button
            type="button"
            onClick={() => setShowDocsModal(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1.5 bg-[#0E2238] border border-chalk-line/20 text-chalk-line rounded hover:border-chalk-line/50 hover:bg-[#132A45] transition-colors"
          >
            Draft Docs
          </button>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1.5 bg-[#0E2238] border border-chalk-line/20 text-chalk-line rounded hover:border-chalk-line/50 hover:bg-[#132A45] transition-colors"
          >
            Export ⤓
          </button>
          <button
            type="button"
            onClick={() => setShowHistoryDrawer(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1.5 bg-[#0E2238] border border-chalk-line/20 text-chalk-line rounded hover:border-chalk-line/50 hover:bg-[#132A45] transition-colors"
          >
            History
          </button>

          <HealthScoreBadge health={healthData} isLoading={isHealthLoading} />

          <select
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value as TemplateType)}
            className="font-mono text-xs uppercase tracking-widest bg-[#0E2238] border border-chalk-line/20 rounded px-2.5 py-1.5 text-chalk-line focus:border-signal-cyan focus:outline-none"
          >
            {TEMPLATES.map((t) => (
              <option key={t} value={t}>
                {t.replace('_', ' ')}
              </option>
            ))}
          </select>

          {scene && <StatusBadge status={scene.status} />}

          {scene && scene.status !== 'published' && (
            <button
              onClick={() => setShowPublishModal(true)}
              className="font-mono text-xs uppercase tracking-widest px-4 py-1.5 bg-signal-cyan hover:bg-signal-cyan/90 text-blueprint-ink rounded transition-all font-bold shadow-[0_0_15px_rgba(76,184,196,0.3)]"
            >
              Publish
            </button>
          )}

          {scene?.status === 'published' && scene.share_slug && (
            <a
              href={`/p/${scene.share_slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs uppercase tracking-widest px-4 py-1.5 border border-olive-success text-olive-success rounded hover:bg-olive-success/15 transition-colors font-bold"
            >
              View Live →
            </a>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* LEFT: Stage list form (Dark Blueprint CAD Panel) */}
        <aside className="w-80 border-r border-chalk-line/15 bg-[#0A1624] flex flex-col overflow-y-auto">
          {/* One-Box Architecture Generator */}
          <div className="p-3.5 border-b border-chalk-line/15 bg-[#08121E]/95 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-brass animate-pulse" />
                <span className="font-mono text-[11px] uppercase tracking-wider font-bold text-brass">
                  ✦ ONE-BOX GENERATOR
                </span>
              </div>
              <div className="flex rounded bg-[#0A1624] border border-chalk-line/15 p-0.5">
                <button
                  type="button"
                  onClick={() => setOneBoxMode('prompt')}
                  className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider rounded font-bold transition-colors ${
                    oneBoxMode === 'prompt' ? 'bg-brass text-blueprint-ink' : 'text-chalk-line/60 hover:text-chalk-line'
                  }`}
                >
                  Prompt
                </button>
                <button
                  type="button"
                  onClick={() => setOneBoxMode('url_spec')}
                  className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider rounded font-bold transition-colors ${
                    oneBoxMode === 'url_spec' ? 'bg-brass text-blueprint-ink' : 'text-chalk-line/60 hover:text-chalk-line'
                  }`}
                >
                  Spec / URL
                </button>
              </div>
            </div>

            {oneBoxMode === 'prompt' ? (
              <>
                <textarea
                  data-testid="one-box-prompt-input"
                  value={oneBoxPrompt}
                  onChange={(e) => setOneBoxPrompt(e.target.value)}
                  placeholder="Describe architecture in one box (e.g. Real-time payment processing with Redis cache & Kafka queue)..."
                  rows={3}
                  className="w-full px-2.5 py-2 rounded bg-[#0A1624] border border-chalk-line/20 text-chalk-line placeholder:text-chalk-line/30 font-body text-xs focus:border-signal-cyan focus:outline-none resize-none"
                />
                <div className="flex flex-wrap gap-1">
                  {[
                    'Event-Driven Streaming',
                    'Zero-Trust Microservices',
                    'CQRS Event Sourcing',
                    'Serverless Edge',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setOneBoxPrompt(chip)}
                      className="px-1.5 py-0.5 rounded bg-[#0D1E30] hover:bg-[#132A45] text-chalk-line/60 hover:text-signal-cyan font-mono text-[9px] border border-chalk-line/10 transition-colors"
                    >
                      +{chip}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <textarea
                data-testid="one-box-spec-input"
                value={oneBoxPrompt}
                onChange={(e) => setOneBoxPrompt(e.target.value)}
                placeholder="Paste OpenAPI/Swagger URL (https://...) or raw YAML / JSON / Mermaid / Docker Compose spec..."
                rows={3}
                className="w-full px-2.5 py-2 rounded bg-[#0A1624] border border-chalk-line/20 text-chalk-line placeholder:text-chalk-line/30 font-mono text-[11px] focus:border-signal-cyan focus:outline-none resize-none"
              />
            )}

            <button
              type="button"
              data-testid="one-box-generate-btn"
              disabled={isOneBoxGenerating || !oneBoxPrompt.trim()}
              onClick={handleOneBoxGenerate}
              className="w-full py-2 px-3 rounded font-mono text-xs uppercase tracking-widest font-bold bg-signal-cyan text-blueprint-ink hover:bg-signal-cyan/90 disabled:opacity-40 transition-all flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(76,184,196,0.25)]"
            >
              {isOneBoxGenerating ? (
                <>
                  <span className="animate-spin">⚙</span> Synthesizing 3D Graph…
                </>
              ) : (
                <>
                  <span>✦</span> Generate Scene
                </>
              )}
            </button>
          </div>

          <div className="p-3.5 border-b border-chalk-line/15 flex items-center justify-between bg-[#08121E]">
            <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/60 font-semibold">
              Stages ({fields.length})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="auto-describe-btn"
                onClick={handleAutoDescribe}
                className="font-mono text-[10px] text-signal-cyan hover:text-cyan-300 font-bold uppercase transition-colors flex items-center gap-1"
                title="Fill missing titles and descriptions with technical specifications"
              >
                <span>✦</span> Auto-Describe
              </button>
              <button
                type="button"
                data-testid="add-stage-btn"
                onClick={() => append({ title: `Stage ${fields.length + 1}`, description: '', color: '#4CB8C4', presenter_notes: '' })}
                className="font-mono text-xs text-brass hover:text-polished-brass font-bold uppercase transition-colors"
              >
                + Add Stage
              </button>
            </div>
          </div>

          <div className="flex-1 p-3.5 space-y-3">
            {fields.map((field, idx) => (
              <div
                key={field.id}
                onClick={() => setActiveIdx(idx)}
                className={`p-3.5 rounded border cursor-pointer transition-all duration-200 ${
                  activeIdx === idx
                    ? 'border-signal-cyan bg-signal-cyan/10 shadow-[0_0_20px_rgba(76,184,196,0.15)] ring-1 ring-signal-cyan/30'
                    : 'border-chalk-line/15 bg-blueprint-ink/60 hover:border-chalk-line/30'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold text-brass flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-brass" />
                    0{idx + 1}
                  </span>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        remove(idx)
                        if (activeIdx >= idx && activeIdx > 0) setActiveIdx((prev) => prev - 1)
                      }}
                      className="font-mono text-xs text-chalk-line/40 hover:text-oxide-red transition-colors"
                      title="Remove Stage"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <input
                  {...register(`stages.${idx}.title` as const)}
                  placeholder="Stage Title"
                  className="w-full font-display text-sm font-semibold border-b border-chalk-line/10 focus:border-signal-cyan focus:outline-none bg-transparent text-chalk-line pb-1"
                />
                <textarea
                  {...register(`stages.${idx}.description` as const)}
                  placeholder="Stage description & latency characteristics..."
                  rows={2}
                  className="w-full mt-2 font-body text-xs text-chalk-line/65 border-none focus:ring-0 bg-transparent resize-none p-0 focus:outline-none"
                />

                {/* Presenter Notes & Narration Audio */}
                {activeIdx === idx && (
                  <div className="mt-3 pt-2.5 border-t border-chalk-line/10 space-y-2.5">
                    <div>
                      <label className="font-mono text-[9px] uppercase tracking-wider text-brass font-bold flex items-center gap-1 mb-1">
                        <span>🎙</span> Presenter Notes (Private)
                      </label>
                      <textarea
                        {...register(`stages.${idx}.presenter_notes` as const)}
                        placeholder="Private talking points, script, or key cues for this stage..."
                        rows={2}
                        className="w-full text-xs font-mono text-chalk-line/80 bg-black/40 border border-chalk-line/15 rounded p-2 focus:border-brass focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-between bg-black/20 border border-chalk-line/10 rounded px-2.5 py-1.5">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-chalk-line/60 uppercase">
                        <span>🔊</span>
                        <span>Narration</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {watchedStages?.[idx]?.narration_asset_id ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[9px] text-olive-success font-semibold border border-olive-success/30 px-1.5 py-0.5 rounded bg-olive-success/10">
                              ✓ Audio Attached
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setValue(`stages.${idx}.narration_asset_id`, null)
                              }}
                              className="text-[9px] font-mono text-chalk-line/40 hover:text-oxide-red"
                              title="Remove audio"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <label className="cursor-pointer font-mono text-[10px] text-signal-cyan hover:text-cyan-300 border border-signal-cyan/30 px-2 py-0.5 rounded bg-signal-cyan/10 transition-colors">
                            {uploadingAudioIdx === idx ? 'Uploading...' : '+ Upload Audio'}
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              disabled={uploadingAudioIdx === idx}
                              onChange={(e) => handleAudioUpload(idx, e.target.files?.[0])}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* RIGHT: 3D Canvas Preview & Chaos Simulator */}
        <main className="flex-1 flex flex-col bg-[#050C14] relative">
          {/* 3D Canvas */}
          <div className="flex-1 relative">
            <CanvasErrorBoundary fallback={<div className="grid h-full place-items-center font-mono text-xs uppercase tracking-widest text-chalk-line/60">Preview unavailable</div>}>
              <LivePreview
                stageCount={fields.length}
                activeIdx={activeIdx}
                stages={watchedStages || []}
                chaosState={chaosState}
                selectedTemplate={selectedTemplate}
                highlightedNodeIds={highlightedNodes}
                connections={customConnections}
                onSelectStage={setActiveIdx}
              />
            </CanvasErrorBoundary>

            {/* Floating Action Buttons */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCopilotDrawer(!showCopilotDrawer)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg font-mono text-xs uppercase tracking-wider font-bold transition-all shadow-xl bg-[#081524]/90 border border-signal-cyan/40 text-signal-cyan hover:bg-signal-cyan hover:text-blueprint-ink"
              >
                <span>✦</span>
                {showCopilotDrawer ? 'Close Copilot' : '✦ AI Copilot'}
              </button>
              <button
                type="button"
                onClick={() => setShowChaosDeck(!showChaosDeck)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-mono text-xs uppercase tracking-wider font-bold transition-all shadow-xl ${
                  showChaosDeck || chaosState.trafficRps > 5000 || chaosState.nodeFailed
                    ? 'bg-polished-brass text-blueprint-ink shadow-[0_0_20px_rgba(201,154,82,0.4)]'
                    : 'bg-blueprint-ink/90 border border-chalk-line/20 text-chalk-line hover:border-polished-brass hover:text-polished-brass'
                }`}
              >
                <span className="animate-pulse">⚡</span>
                {showChaosDeck ? 'Close Chaos' : '⚡ Chaos Deck'}
              </button>
            </div>

            {/* Floating Interactive Chaos & Traffic Simulation Modal / Overlay */}
            {showChaosDeck && (
              <div className="absolute top-16 right-4 z-20 w-full max-w-md animate-fade-in">
                <ChaosControlDeck
                  state={chaosState}
                  onChange={setChaosState}
                  compact
                  className="shadow-2xl border-chalk-line/30"
                />
              </div>
            )}
          </div>

          {/* Bottom Telemetry Bar */}
          <div className="px-5 py-2.5 flex items-center justify-between border-t border-chalk-line/15 bg-[#081524]/90">
            <div className="flex items-center gap-4">
              <span className="font-mono text-xs text-signal-cyan font-bold uppercase tracking-widest">
                STAGE {String(activeIdx + 1).padStart(2, '0')} / {String(fields.length).padStart(2, '0')}
              </span>
              <span className="font-mono text-xs text-chalk-line/40">·</span>
              <span className="font-mono text-xs text-chalk-line/70">
                {watchedStages?.[activeIdx]?.title || `Stage ${activeIdx + 1}`}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-xs text-brass uppercase tracking-widest">
                Topology: {selectedTemplate.replace(/_/g, ' ')}
              </span>
              <span className="font-mono text-xs text-chalk-line/40">·</span>
              <span className="font-mono text-xs text-chalk-line/50">
                Left Drag: Rotate · Right Drag: Pan · Scroll: Zoom
              </span>
            </div>
          </div>
        </main>
      </div>

      {/* AI Copilot & Risk Radar Drawer */}
      <AICopilotDrawer
        isOpen={showCopilotDrawer}
        onClose={() => setShowCopilotDrawer(false)}
        stages={watchedStages || []}
        connections={customConnections}
        onHighlightNodes={setHighlightedNodes}
        onApplyPatch={handleApplyAIPatch}
      />

      {/* Modals & Drawers */}
      <DraftFromDocsModal
        isOpen={showDocsModal}
        onClose={() => setShowDocsModal(false)}
        onAcceptStages={handleAcceptDocsStages}
      />
      {scene && (
        <PublishChecklistModal
          isOpen={showPublishModal}
          sceneId={scene.id}
          onClose={() => setShowPublishModal(false)}
          onConfirmPublish={() => publish.mutate(scene.id)}
          isPublishing={publish.isPending}
        />
      )}
      {scene && (
        <VersionHistoryDrawer
          isOpen={showHistoryDrawer}
          sceneId={scene.id}
          onClose={() => setShowHistoryDrawer(false)}
        />
      )}
      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        sceneId={scene?.id || id || 'current'}
        sceneTitle={scene?.title || 'Architecture Spec'}
      />
      <AISceneGeneratorModal
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        projectId={id}
        sceneId={scene?.id}
        onApplied={(updatedScene) => {
          if (updatedScene) {
            const nextStages =
              updatedScene.stages && updatedScene.stages.length > 0
                ? updatedScene.stages.map((s: any) => ({
                    title: s.title || 'Stage',
                    description: s.description || '',
                    color: s.color || '#4CB8C4',
                    presenter_notes: s.presenter_notes || '',
                    narration_asset_id: s.narration_asset_id || null,
                  }))
                : updatedScene.config_json?.stages && updatedScene.config_json.stages.length > 0
                ? updatedScene.config_json.stages.map((s: any) => ({
                    title: s.title || 'Stage',
                    description: s.description || '',
                    color: s.color || '#4CB8C4',
                    presenter_notes: s.presenter_notes || '',
                    narration_asset_id: null,
                  }))
                : null
            if (nextStages) {
              reset({ stages: nextStages })
              if (updatedScene.template_type) {
                setSelectedTemplate(updatedScene.template_type as TemplateType)
              }
              if (updatedScene.config_json?.edges) {
                setCustomConnections(
                  updatedScene.config_json.edges.map((e: any) => ({ from: e.from_node, to: e.to_node }))
                )
              }
              setActiveIdx(0)
            }
          }
          qc.invalidateQueries({ queryKey: ['scene', id] })
          qc.invalidateQueries({ queryKey: ['scenes', id] })
        }}
        onSceneCreated={() => {
          qc.invalidateQueries({ queryKey: ['scene', id] })
          qc.invalidateQueries({ queryKey: ['scenes', id] })
        }}
      />
    </div>
  )
}
