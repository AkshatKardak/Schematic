/**
 * SceneBuilder.tsx — Professional CAD Studio Architecture Workspace
 * ─────────────────────────────────────────────────────────────────
 * Fully redesigned 3-pane CAD studio with:
 * - StudioShell with LeftRail, CanvasViewport, Inspector, TopBar, and StageTimeline
 * - Deterministic Auto-Fit 3D Camera framing
 * - One-Box natural language & OpenAPI spec generation
 * - Inspector panel for deep editing, audio attachments, and connection topology
 * - Real-time collaboration cursor layer
 * - Full modal suite: AI Copilot, Chaos Deck, Docs Draft, Export, History, Publish
 */

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import api from '../lib/api'
import { playChapterChangeSound, playActionTone } from '../lib/soundEngine'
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
import { compileNaturalLanguageToSystem } from '../lib/nlCompiler'
import DraftFromDocsModal from '../components/DraftFromDocsModal'
import PublishChecklistModal from '../components/PublishChecklistModal'
import VersionHistoryDrawer from '../components/VersionHistoryDrawer'
import ExportModal from '../components/ExportModal'
import AISceneGeneratorModal from '../components/AISceneGeneratorModal'
import ChaosControlDeck, { type ChaosState } from '../components/ChaosControlDeck'
import AICopilotDrawer from '../components/AICopilotDrawer'
import { useSceneCollaboration } from '../hooks/useSceneCollaboration'
import { CursorLayer } from '../components/CursorLayer'
import StudioShell from '../components/studio/StudioShell'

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
  id: z.string().optional(),
  title: z.string().min(1, 'Required'),
  description: z.string(),
  color: z.string(),
  presenter_notes: z.string().optional(),
  narration_asset_id: z.string().nullable().optional(),
  architectural_type: z.enum(['Gateway', 'Security', 'Service', 'Database', 'Queue', 'Cache']).optional(),
  node_id: z.string().optional(),
  focus_node_ids: z.array(z.string()).optional(),
  focus_edge_ids: z.array(z.string()).optional(),
})

const serializeSnapshot = (
  template: TemplateType,
  stages: Array<Record<string, any>>,
  connections: InferredConnection[]
) =>
  JSON.stringify({
    template,
    stages: stages.map((s) => ({
      id: s.id || '',
      title: s.title || '',
      description: s.description || '',
      color: s.color || '#4CB8C4',
      presenter_notes: s.presenter_notes || '',
      narration_asset_id: s.narration_asset_id ?? null,
      architectural_type: s.architectural_type || '',
    })),
    connections: connections.map((c) => ({
      from: c.from,
      to: c.to,
      protocol: c.protocol || 'HTTPS',
    })),
  })

const sceneSchema = z.object({
  stages: z.array(stageSchema).min(1, 'Add at least one stage'),
})

type FormData = z.infer<typeof sceneSchema>

export default function SceneBuilder() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const showToast = useUIStore((s) => s.showToast)

  const [activeIdx, setActiveIdx] = useState(0)
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('linear_pipeline')
  const [customConnections, setCustomConnections] = useState<InferredConnection[]>([])

  // Chaos & Traffic Simulation Deck State
  const [showChaosDeck, setShowChaosDeck] = useState(false)
  const [chaosState, setChaosState] = useState<ChaosState>({
    trafficRps: 1250,
    injectedLatencyMs: 15,
    nodeFailed: false,
  })

  // AI Copilot & Risk Radar Drawer State
  const prevActiveIdxRef = useRef(0)
  useEffect(() => {
    if (prevActiveIdxRef.current !== activeIdx) {
      prevActiveIdxRef.current = activeIdx
      playChapterChangeSound()
    }
  }, [activeIdx])

  const prevNodeFailedRef = useRef(false)
  useEffect(() => {
    if (prevNodeFailedRef.current !== chaosState.nodeFailed) {
      prevNodeFailedRef.current = chaosState.nodeFailed
      playActionTone(chaosState.nodeFailed ? 'fails' : 'recovers')
    }
  }, [chaosState.nodeFailed])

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

  // Scene Query
  const {
    data: scene,
    isLoading,
    isError,
    error,
    refetch: refetchScene,
  } = useQuery<Scene>({
    queryKey: ['scene', id],
    queryFn: async () => {
      const res = await api.get(`/projects/${id}/scenes`)
      const list = res.data
      return Array.isArray(list) ? (list[0] ?? null) : (list ?? null)
    },
    enabled: !!id,
    retry: (failureCount, err: any) => {
      if (err?.response?.status === 404 || err?.status === 404) return false
      return failureCount < 1
    },
  })

  // 404 Redirect to Dashboard
  useEffect(() => {
    if (isError && error) {
      const status = (error as any)?.response?.status || (error as any)?.status
      if (status === 404) {
        showToast('Project not found', 'error')
        navigate('/dashboard', { replace: true })
      }
    }
  }, [isError, error, navigate, showToast])

  // Health Score Query
  const { data: healthData, isLoading: isHealthLoading } = useQuery<HealthScore>({
    queryKey: ['scene-health', scene?.id],
    queryFn: () => api.get(`/scenes/${scene?.id}/health`).then((r) => r.data),
    enabled: !!scene?.id,
  })

  // Project Query
  const { data: project, isLoading: isProjectLoading } = useQuery<Project>({
    queryKey: ['project', id],
    queryFn: () => api.get(`/projects/${id}`).then((r) => r.data),
    enabled: !!id,
  })

  // One-Box Architecture Automation State
  const [oneBoxPrompt, setOneBoxPrompt] = useState('')
  const [oneBoxMode, setOneBoxMode] = useState<'prompt' | 'url_spec'>('prompt')
  const [isOneBoxGenerating, setIsOneBoxGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Form State — start empty while loading so starter stages never flash over a loaded scene
  const {
    register,
    control,
    watch,
    reset,
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(sceneSchema),
    defaultValues: {
      stages: [],
    },
  })

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'stages' })
  const watchedStages = watch('stages')

  // Track initial load completion & last saved snapshot for debounced autosave
  const hasPopulatedRef = useRef(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const lastSavedSnapshotRef = useRef<string>('')
  useEffect(() => {
    if (isLoading || isProjectLoading) return
    if (isError) {
      reset({ stages: [] })
      return
    }
    if (hasPopulatedRef.current) return

    if (scene != null) {
      if (scene.template_type) {
        setSelectedTemplate(scene.template_type)
      }
      const existing =
        scene.stages && scene.stages.length > 0
          ? scene.stages.map((s: any) => ({
              id: s.id,
              node_id: s.node_id,
              title: s.title || 'Stage',
              description: s.description || '',
              color: s.color || '#4CB8C4',
              presenter_notes: s.presenter_notes || '',
              narration_asset_id: s.narration_asset_id || null,
              focus_node_ids: Array.isArray(s.focus_node_ids) ? s.focus_node_ids.map(String) : undefined,
              focus_edge_ids: Array.isArray(s.focus_edge_ids) ? s.focus_edge_ids.map(String) : undefined,
            }))
          : scene.config_json?.stages && scene.config_json.stages.length > 0
          ? scene.config_json.stages.map((s: any) => ({
              id: s.id,
              node_id: s.node_id,
              title: s.title || 'Stage',
              description: s.description || '',
              color: s.color || '#4CB8C4',
              presenter_notes: s.presenter_notes || '',
              narration_asset_id: null,
              focus_node_ids: Array.isArray(s.focus_node_ids) ? s.focus_node_ids.map(String) : undefined,
              focus_edge_ids: Array.isArray(s.focus_edge_ids) ? s.focus_edge_ids.map(String) : undefined,
            }))
          : null

      const cfgAny = scene.config_json as any
      let initialConnections: InferredConnection[] = []
      if (Array.isArray(scene.edges) && scene.edges.length > 0) {
        initialConnections = scene.edges.map((e) => ({
          from: e.from_node_id,
          to: e.to_node_id,
          protocol: e.protocol || 'HTTPS',
          latencyMs: e.latency_ms,
        }))
        setCustomConnections(initialConnections)
      } else if (Array.isArray(cfgAny?.edges) && cfgAny.edges.length > 0) {
        initialConnections = cfgAny.edges.map((e: any) => ({
          from: e.from_node || e.from || e.from_node_id,
          to: e.to_node || e.to || e.to_node_id,
          protocol: e.protocol || 'HTTPS',
          latencyMs: e.latency_ms ?? e.latencyMs,
        }))
        setCustomConnections(initialConnections)
      } else if (Array.isArray(cfgAny?.connections) && cfgAny.connections.length > 0) {
        initialConnections = cfgAny.connections.map((c: any) => ({
          from: c.from,
          to: c.to,
          protocol: c.protocol || 'HTTPS',
          latencyMs: c.latencyMs,
        }))
        setCustomConnections(initialConnections)
      }

      if (existing && existing.length > 0) {
        reset({ stages: existing })
        lastSavedSnapshotRef.current = serializeSnapshot(
          scene.template_type || selectedTemplate,
          existing,
          initialConnections
        )
        hasPopulatedRef.current = true
        setIsInitialized(true)
        return
      }
    }

    // Only seed starter stages once loading succeeded cleanly with no populated stages
    if (project || scene !== undefined) {
      const starter = generateStarterStages(
        project?.name || scene?.title || 'System Architecture',
        project?.description || ''
      )
      reset({ stages: starter })
      lastSavedSnapshotRef.current = serializeSnapshot(
        scene?.template_type || selectedTemplate,
        starter,
        customConnections
      )
      if (project?.name || scene != null || !id) {
        hasPopulatedRef.current = true
        setIsInitialized(true)
      }
    }
  }, [scene, project, isLoading, isProjectLoading, isError, reset, id])

  // Debounced autosave (~800ms) to PATCH /scenes/:id whenever stages, template, or conduits change
  const latestAutosaveRef = useRef({
    template: selectedTemplate,
    stages: watchedStages || [],
    connections: customConnections,
    configJson: scene?.config_json,
  })
  latestAutosaveRef.current = {
    template: selectedTemplate,
    stages: watchedStages || [],
    connections: customConnections,
    configJson: scene?.config_json,
  }

  const currentSnapshot = serializeSnapshot(
    selectedTemplate,
    watchedStages || [],
    customConnections
  )
  const sceneId = scene?.id

  useEffect(() => {
    if (isLoading || isError || !isInitialized || !sceneId) return
    if (currentSnapshot === lastSavedSnapshotRef.current) return

    setIsSaving(true)
    const snapshotToSave = currentSnapshot

    const timer = setTimeout(async () => {
      const { template, stages, connections, configJson } = latestAutosaveRef.current
      try {
        const baseConfig =
          typeof configJson === 'object' && configJson ? configJson : {}
        await api.patch(`/scenes/${sceneId}`, {
          template_type: template,
          config_json: {
            ...baseConfig,
            template,
            stages,
            connections,
          },
        })
        lastSavedSnapshotRef.current = snapshotToSave
        qc.invalidateQueries({ queryKey: ['scene-health', sceneId] })
        qc.invalidateQueries({ queryKey: ['scene-versions', sceneId] })
      } catch {
        showToast('Could not autosave scene changes', 'error')
      } finally {
        setIsSaving(false)
      }
    }, 800)

    return () => clearTimeout(timer)
  }, [currentSnapshot, isLoading, isError, isInitialized, sceneId, qc, showToast])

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
            replace(parsed.stages)
            reset({ stages: parsed.stages })
            setSelectedTemplate(parsed.template)
            setActiveIdx(0)
            showToast(`✦ Generated ${parsed.stages.length} stages from OpenAPI spec`, 'success')
            setIsOneBoxGenerating(false)
            return
          } catch {
            const parsed = parseSpecToStages(input)
            replace(parsed.stages)
            reset({ stages: parsed.stages })
            setSelectedTemplate(parsed.template)
            setActiveIdx(0)
            showToast(`✦ Generated ${parsed.stages.length} stages from spec URL`, 'success')
            setIsOneBoxGenerating(false)
            return
          }
        } else {
          const parsed = parseSpecToStages(input)
          replace(parsed.stages)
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
        const expertMode = useUIStore.getState().expertView
        const res = await api.post<{ scene_config: any; used_fallback?: boolean; notice?: string | null }>('/ai/generate-scene', {
          prompt: input,
          project_id: id,
          expert_mode: expertMode,
        })
        const config = res.data?.scene_config
        if (config?.stages && config.stages.length > 0) {
          const newStages = config.stages.map((s: any, idx: number) => ({
            id: s.id,
            title: s.title || `Step ${idx + 1}`,
            description: s.description || inferTechnicalDescription(s.title || '', idx, config.stages.length),
            color: idx === 0 ? '#4CB8C4' : idx % 2 === 1 ? '#A67C3D' : '#6E8B5C',
            presenter_notes: inferPresenterNotes(s.title || ''),
            focus_node_ids: Array.isArray(s.focus_node_ids) ? s.focus_node_ids : undefined,
            camera_keyframe: s.camera_keyframe,
          }))
          replace(newStages)
          reset({ stages: newStages })
          if (config.edges && config.edges.length > 0) {
            setCustomConnections(config.edges.map((e: any) => ({ from: e.from_node, to: e.to_node })))
          }
          setActiveIdx(0)
          if (res.data?.used_fallback && res.data?.notice) {
            showToast(res.data.notice, 'info')
          } else {
            showToast(`✦ Generated ${newStages.length} stages and layout in one shot!`, 'success')
          }
          setIsOneBoxGenerating(false)
          return
        }
      } catch {
        // Offline / fallback heuristic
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

  // Duplicate a stage
  const handleDuplicateStage = (idx: number) => {
    const current = watch('stages') || []
    if (idx < 0 || idx >= current.length) return
    const src = current[idx]
    append({
      title: `${src.title} (Copy)`,
      description: src.description,
      color: src.color || '#4CB8C4',
      presenter_notes: src.presenter_notes || '',
    })
    showToast(`Duplicated Stage 0${idx + 1}`, 'info')
  }

  // Delete a stage
  const handleDeleteStage = (idx: number) => {
    remove(idx)
    if (activeIdx >= idx && activeIdx > 0) {
      setActiveIdx((prev) => prev - 1)
    }
    showToast(`Stage removed`, 'info')
  }

  // Add edge between stages
  const handleAddConnection = (from: string | number, to: string | number, protocol: string) => {
    setCustomConnections((prev) => [...prev, { from, to, protocol }])
    showToast(`✦ Route added (${protocol})`, 'success')
  }

  // Remove edge
  const handleRemoveConnection = (index: number) => {
    setCustomConnections((prev) => prev.filter((_, i) => i !== index))
    showToast(`Route removed`, 'info')
  }

  // Apply AI Copilot Recommendation Patch
  const handleApplyAIPatch = (patch: any, rec: any) => {
    const current = watch('stages') || []
    const { stages: nextStages, description } = applyAutoFixPatch(current, patch, rec)
    reset({ stages: nextStages })
    showToast(`⚡ Applied AI Fix: ${description}`, 'success')
  }

  // Audio Upload handler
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

  const [publishedShareUrl, setPublishedShareUrl] = useState<string | null>(null)
  const [copiedShareUrl, setCopiedShareUrl] = useState(false)

  // Publish Mutation
  const publish = useMutation({
    mutationFn: (sceneId: string) => api.post(`/scenes/${sceneId}/publish`, {}),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['scene', id] })
      qc.invalidateQueries({ queryKey: ['scene-health', scene?.id] })
      setShowPublishModal(false)
      const slug = res?.data?.share_slug || scene?.share_slug
      if (slug && typeof window !== 'undefined') {
        setPublishedShareUrl(`${window.location.origin}/p/${slug}`)
      }
      setCopiedShareUrl(false)
      showToast('Story published! Share link ready.', 'success')
    },
  })

  // Accept Docs Stages
  const handleAcceptDocsStages = (newStages: { title: string; description: string }[]) => {
    newStages.forEach((s) => {
      append({ title: s.title, description: s.description, color: '#4CB8C4', presenter_notes: '' })
    })
  }

  // 1. Loading Skeleton State (Requirement F.1)
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050C16] text-chalk-line flex flex-col">
        {/* Top bar skeleton */}
        <div className="h-14 border-b border-chalk-line/15 bg-[#081524] px-6 flex items-center justify-between">
          <div className="h-6 w-32 bg-chalk-line/10 rounded animate-pulse" />
          <div className="h-8 w-64 bg-chalk-line/10 rounded animate-pulse" />
        </div>
        {/* 3-Pane Skeleton */}
        <div className="flex-1 flex">
          <div className="w-80 border-r border-chalk-line/15 bg-[#081524] p-4 space-y-4">
            <div className="h-8 bg-chalk-line/10 rounded animate-pulse" />
            <div className="h-24 bg-chalk-line/10 rounded animate-pulse" />
            <div className="h-24 bg-chalk-line/10 rounded animate-pulse" />
          </div>
          <div className="flex-1 bg-[#050C16] flex items-center justify-center">
            <div className="text-center space-y-3 font-mono text-xs text-chalk-line/50">
              <span className="w-4 h-4 rounded-full border-2 border-signal-cyan border-t-transparent animate-spin inline-block" />
              <p>INITIALIZING CAD BLUEPRINT STUDIO…</p>
            </div>
          </div>
          <div className="w-80 border-l border-chalk-line/15 bg-[#081524] p-4 space-y-4 hidden lg:block">
            <div className="h-8 bg-chalk-line/10 rounded animate-pulse" />
            <div className="h-32 bg-chalk-line/10 rounded animate-pulse" />
          </div>
        </div>
        {/* Timeline skeleton */}
        <div className="h-10 border-t border-chalk-line/15 bg-[#081524] px-6 flex items-center justify-between">
          <div className="h-4 w-40 bg-chalk-line/10 rounded animate-pulse" />
        </div>
      </div>
    )
  }

  // 2. Error Retry State (Requirement F.2)
  if (isError && !((error as any)?.response?.status === 404 || (error as any)?.status === 404)) {
    return (
      <div className="min-h-screen bg-[#050C16] flex items-center justify-center p-6 text-chalk-line">
        <div className="max-w-md w-full p-8 rounded border border-oxide-red/40 bg-[#12080D] text-center shadow-2xl">
          <div className="w-12 h-12 mx-auto mb-4 rounded border border-oxide-red/60 bg-oxide-red/10 flex items-center justify-center text-oxide-red font-mono text-xl">
            ✕
          </div>
          <h3 className="font-heading text-lg font-bold uppercase tracking-wider text-chalk-line mb-2">
            Failed to Load Scene
          </h3>
          <p className="font-body text-xs text-chalk-line/60 mb-6 leading-relaxed">
            An unexpected connection error occurred while loading this architecture blueprint.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => refetchScene()}
              className="px-4 py-2 bg-signal-cyan text-blueprint-ink font-mono text-xs uppercase tracking-widest font-bold rounded hover:bg-signal-cyan/90 transition-all"
            >
              Retry Connection
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 border border-chalk-line/30 text-chalk-line/80 font-mono text-xs uppercase tracking-widest rounded hover:border-chalk-line"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div onPointerMove={handlePointerMove} className="min-h-screen bg-[#050C16] flex flex-col relative">
      {/* Collaboration Live Cursor Layer */}
      <CursorLayer collaborators={collaborators} />

      {/* Master Studio Shell */}
      <StudioShell
        fields={fields}
        sceneTitle={scene?.title || project?.name || 'System Architecture Spec'}
        onTitleChange={(title) => {
          if (scene?.id) {
            api.patch(`/scenes/${scene.id}`, { title }).then(() => {
              showToast('Scene renamed', 'success')
              qc.invalidateQueries({ queryKey: ['scene', id] })
            })
          }
        }}
        selectedTemplate={selectedTemplate}
        onSelectTemplate={setSelectedTemplate}
        templates={TEMPLATES}
        healthData={healthData}
        isHealthLoading={isHealthLoading}
        collaboratorCount={collaboratorCount}
        isSaving={isSaving}
        sceneStatus={scene?.status || undefined}
        shareSlug={scene?.share_slug || undefined}
        onNavigateDashboard={() => navigate('/dashboard')}
        stages={watchedStages || []}
        nodes={scene?.nodes || []}
        activeIdx={activeIdx}
        onSelectStage={setActiveIdx}
        onAddStage={() => append({ title: `Stage ${fields.length + 1}`, description: '', color: '#4CB8C4', presenter_notes: '' })}
        onDuplicateStage={handleDuplicateStage}
        onDeleteStage={handleDeleteStage}
        onAutoDescribe={handleAutoDescribe}
        oneBoxPrompt={oneBoxPrompt}
        setOneBoxPrompt={setOneBoxPrompt}
        oneBoxMode={oneBoxMode}
        setOneBoxMode={setOneBoxMode}
        isOneBoxGenerating={isOneBoxGenerating}
        onOneBoxGenerate={handleOneBoxGenerate}
        connections={customConnections}
        onAddConnection={handleAddConnection}
        onRemoveConnection={handleRemoveConnection}
        chaosState={chaosState}
        highlightedNodeIds={highlightedNodes}
        uploadingAudioIdx={uploadingAudioIdx}
        onAudioUpload={handleAudioUpload}
        onOpenCopilot={() => setShowCopilotDrawer(true)}
        onOpenGeneratorModal={() => setShowAIModal(true)}
        onOpenDocsModal={() => setShowDocsModal(true)}
        onOpenExportModal={() => setShowExportModal(true)}
        onOpenHistoryDrawer={() => setShowHistoryDrawer(true)}
        onOpenPublishModal={() => setShowPublishModal(true)}
        register={register}
        setValue={setValue}
        watch={watch}
      />

      {/* Phase G: Publish Celebration Share Card */}
      {publishedShareUrl && (
        <div
          data-testid="publish-celebration-card"
          className="fixed bottom-20 right-6 z-50 w-80 rounded border border-olive-success/60 bg-blueprint-ink/95 p-4 shadow-2xl backdrop-blur-md animate-[fadeIn_0.25s_ease-out]"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-olive-success font-bold">
              ✦ Story Published
            </span>
            <button
              type="button"
              onClick={() => setPublishedShareUrl(null)}
              className="text-xs text-chalk-line/50 hover:text-white"
            >
              ✕
            </button>
          </div>
          <p className="font-body text-xs text-chalk-line/80 mb-3">
            Your interactive story is live and ready to share.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="copy-share-url-btn"
              onClick={() => {
                navigator.clipboard?.writeText(publishedShareUrl).catch(() => {})
                setCopiedShareUrl(true)
              }}
              className="flex-1 rounded bg-signal-cyan px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-blueprint-ink hover:bg-signal-cyan/90 transition-colors"
            >
              {copiedShareUrl ? 'Copied!' : 'Copy Share Link'}
            </button>
            <a
              href={publishedShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded border border-chalk-line/30 px-2.5 py-1.5 font-mono text-[11px] uppercase text-chalk-line hover:border-white hover:text-white"
            >
              Open ↗
            </a>
          </div>
        </div>
      )}

      {/* Floating Action Bar for Chaos Deck & Copilot */}
      <div className="absolute top-16 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowChaosDeck(!showChaosDeck)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded font-mono text-[11px] uppercase tracking-wider font-bold transition-all shadow-xl ${
            showChaosDeck || chaosState.trafficRps > 5000 || chaosState.nodeFailed
              ? 'bg-brass text-blueprint-ink shadow-[0_0_15px_rgba(166,124,61,0.4)]'
              : 'bg-[#081524]/90 border border-chalk-line/20 text-chalk-line/80 hover:border-brass hover:text-brass'
          }`}
        >
          <span className="animate-pulse">⚡</span>
          {showChaosDeck ? 'Close Chaos' : '⚡ Chaos Deck'}
        </button>
      </div>

      {/* Floating Interactive Chaos & Traffic Simulation Deck */}
      {showChaosDeck && (
        <div className="absolute top-28 right-4 z-30 w-full max-w-md animate-fade-in">
          <ChaosControlDeck
            state={chaosState}
            onChange={setChaosState}
            compact
            className="shadow-2xl border-chalk-line/30"
          />
        </div>
      )}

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
                    id: s.id,
                    title: s.title || 'Stage',
                    description: s.description || '',
                    color: s.color || '#4CB8C4',
                    presenter_notes: s.presenter_notes || '',
                    narration_asset_id: s.narration_asset_id || null,
                    focus_node_ids: Array.isArray(s.focus_node_ids) ? s.focus_node_ids.map(String) : undefined,
                    focus_edge_ids: Array.isArray(s.focus_edge_ids) ? s.focus_edge_ids.map(String) : undefined,
                  }))
                : updatedScene.config_json?.stages && updatedScene.config_json.stages.length > 0
                ? updatedScene.config_json.stages.map((s: any) => ({
                    id: s.id,
                    title: s.title || 'Stage',
                    description: s.description || '',
                    color: s.color || '#4CB8C4',
                    presenter_notes: s.presenter_notes || '',
                    narration_asset_id: null,
                    focus_node_ids: Array.isArray(s.focus_node_ids) ? s.focus_node_ids.map(String) : undefined,
                    focus_edge_ids: Array.isArray(s.focus_edge_ids) ? s.focus_edge_ids.map(String) : undefined,
                  }))
                : null
            if (nextStages) {
              reset({ stages: nextStages })
              if (updatedScene.template_type) {
                setSelectedTemplate(updatedScene.template_type as TemplateType)
              }
              if (Array.isArray(updatedScene.edges) && updatedScene.edges.length > 0) {
                setCustomConnections(
                  updatedScene.edges.map((e: any) => ({
                    from: e.from_node_id,
                    to: e.to_node_id,
                    protocol: e.protocol || 'HTTPS',
                  }))
                )
              } else if (updatedScene.config_json?.edges) {
                setCustomConnections(
                  updatedScene.config_json.edges.map((e: any) => ({
                    from: e.from_node,
                    to: e.to_node,
                    protocol: e.protocol || 'HTTPS',
                  }))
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
