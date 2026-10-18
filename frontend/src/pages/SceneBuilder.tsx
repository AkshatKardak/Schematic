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
import type { Scene, TemplateType, HealthScore } from '../lib/types'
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

function LivePreview({
  stageCount,
  activeIdx,
  stages,
  chaosState,
  selectedTemplate,
  highlightedNodeIds,
  onSelectStage,
}: {
  stageCount: number
  activeIdx: number
  stages: { id?: string; title: string; color?: string }[]
  chaosState: ChaosState
  selectedTemplate: TemplateType
  highlightedNodeIds?: string[]
  onSelectStage: (idx: number) => void
}) {
  const positions = useMemo(() => {
    const count = Math.max(stageCount, 1)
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
    // Default linear pipeline
    const spacing = 2.4
    return Array.from({ length: count }, (_, index): [number, number, number] => [
      index * spacing - ((count - 1) * spacing) / 2,
      0,
      0,
    ])
  }, [stageCount, selectedTemplate])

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

      {/* Animated Conduit Lines */}
      {positions.slice(1).map((pos, i) => {
        const isHighTraffic = chaosState.trafficRps > 5000
        const lineColor = isHighTraffic ? '#C99A52' : '#4CB8C4'
        return (
          <Line
            key={i}
            points={[positions[i], pos]}
            color={lineColor}
            lineWidth={isHighTraffic ? 2.5 : 1.5}
            transparent
            opacity={0.8}
          />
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

  const {
    register,
    control,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(sceneSchema),
    defaultValues: { stages: [{ title: 'Ingestion Gateway', description: 'Real-time API ingress', color: '#4CB8C4', presenter_notes: '' }] },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'stages' })
  const watchedStages = watch('stages')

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
          <div className="p-4 border-b border-chalk-line/15 flex items-center justify-between bg-[#08121E]">
            <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/60 font-semibold">
              Stages ({fields.length})
            </span>
            <button
              type="button"
              onClick={() => append({ title: `Stage ${fields.length + 1}`, description: '', color: '#4CB8C4', presenter_notes: '' })}
              className="font-mono text-xs text-brass hover:text-polished-brass font-bold uppercase transition-colors"
            >
              + Add Stage
            </button>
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
        onHighlightNodes={setHighlightedNodes}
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
        onSceneCreated={() => {
          qc.invalidateQueries({ queryKey: ['scene', id] })
        }}
      />
    </div>
  )
}
