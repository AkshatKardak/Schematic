import { useMemo, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import api from '../lib/api'
import type { Scene, TemplateType, HealthScore } from '../lib/types'
import StatusBadge from '../components/StatusBadge'
import InlinePulse from '../components/Spinner'
import HealthScoreBadge from '../components/HealthScoreBadge'
import DraftFromDocsModal from '../components/DraftFromDocsModal'
import PublishChecklistModal from '../components/PublishChecklistModal'
import VersionHistoryDrawer from '../components/VersionHistoryDrawer'
import CanvasErrorBoundary from '../components/CanvasErrorBoundary'
import ExportModal from '../components/ExportModal'
import XRScene from '../components/XRScene'
import AISceneGeneratorModal from '../components/AISceneGeneratorModal'
import { useSceneCollaboration } from '../hooks/useSceneCollaboration'
import { CursorLayer } from '../components/CursorLayer'

const TEMPLATES: TemplateType[] = ['linear_pipeline', 'hub_spoke', 'warehouse_grid', 'branching']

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

function LivePreview({ stageCount, activeIdx }: { stageCount: number; activeIdx: number }) {
  const positions = useMemo(() => {
    const count = Math.max(stageCount, 1)
    const spacing = 2.2
    return Array.from({ length: count }, (_, index): [number, number, number] => [
      index * spacing - ((count - 1) * spacing) / 2,
      0,
      0,
    ])
  }, [stageCount])

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0, 8], fov: 50 }}
    >
      {positions.map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[0.45, 0.45, 0.45]} />
          <meshBasicMaterial
            color={i === activeIdx ? '#4CB8C4' : '#C9D6E3'}
            wireframe
          />
        </mesh>
      ))}
      {positions.slice(1).map((pos, i) => (
        <Line
          key={i}
          points={[positions[i], pos]}
          color="#A67C3D"
          lineWidth={1.2}
          transparent
          opacity={0.7}
        />
      ))}
    </Canvas>
  )
}

export default function SceneBuilder() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [activeIdx, setActiveIdx] = useState(0)
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('linear_pipeline')

  // Modals state
  const [showDocsModal, setShowDocsModal] = useState(false)
  const [showPublishModal, setShowPublishModal] = useState(false)
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showXRMode, setShowXRMode] = useState(false)
  const [showAIModal, setShowAIModal] = useState(false)

  // Real-time collaboration hook
  const { collaborators, collaboratorCount, sendCursor } = useSceneCollaboration(id || 'editor')

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      sendCursor(e.clientX, e.clientY, 0)
    },
    [sendCursor]
  )

  const { data: scene, isLoading } = useQuery<Scene>({
    queryKey: ['scene', id],
    queryFn: () => api.get(`/projects/${id}/scenes`),
    enabled: !!id,
  })

  const { data: healthData, isLoading: isHealthLoading } = useQuery<HealthScore>({
    queryKey: ['scene-health', scene?.id],
    queryFn: () => api.get(`/scenes/${scene?.id}/health`),
    enabled: !!scene?.id,
  })

  const {
    register,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(sceneSchema),
    defaultValues: { stages: [{ title: '', description: '', color: '#A67C3D', presenter_notes: '' }] },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'stages' })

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
      append({ title: s.title, description: s.description, color: '#A67C3D', presenter_notes: '' })
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-blueprint-paper flex items-center justify-center">
        <InlinePulse rows={5} />
      </div>
    )
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      className="min-h-screen bg-blueprint-paper flex flex-col relative"
    >
      {/* Collaboration Live Cursor Layer */}
      <CursorLayer collaborators={collaborators} />

      {/* Top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3 border-b border-steel-border bg-blueprint-paper">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="font-display text-base font-semibold">
            <span className="text-brass">SCH</span>
            <span className="text-graphite-text">EMATIC</span>
          </button>

          {collaboratorCount > 1 && (
            <span className="flex items-center gap-1.5 rounded bg-signal-cyan/10 border border-signal-cyan/30 px-2 py-0.5 font-mono text-[10px] text-signal-cyan uppercase tracking-widest font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
              {collaboratorCount} Editors Live
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setShowAIModal(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1 bg-brass/10 border border-brass/40 text-brass rounded hover:bg-brass hover:text-blueprint-ink transition-colors font-semibold"
          >
            ✦ AI Generator
          </button>
          <button
            type="button"
            onClick={() => setShowDocsModal(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1 bg-white border border-steel-border text-graphite-text rounded hover:bg-blueprint-paper transition-colors"
          >
            Draft from Docs
          </button>
          <button
            type="button"
            onClick={() => setShowXRMode(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1 bg-white border border-steel-border text-graphite-text rounded hover:bg-blueprint-paper transition-colors font-bold"
          >
            AR / VR 🥽
          </button>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1 bg-white border border-steel-border text-graphite-text rounded hover:bg-blueprint-paper transition-colors"
          >
            Export Spec ⤓
          </button>
          <button
            type="button"
            onClick={() => setShowHistoryDrawer(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1 bg-white border border-steel-border text-graphite-text rounded hover:bg-blueprint-paper transition-colors"
          >
            History
          </button>
          <HealthScoreBadge health={healthData} isLoading={isHealthLoading} />

          <select
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value as TemplateType)}
            className="font-mono text-xs uppercase tracking-widest bg-white border border-steel-border rounded px-2 py-1 text-graphite-text"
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
              className="font-mono text-xs uppercase tracking-widest px-4 py-1.5 bg-brass hover:bg-polished-brass text-blueprint-ink rounded transition-colors font-semibold"
            >
              Publish
            </button>
          )}
          {scene?.status === 'published' && scene.share_slug && (
            <a
              href={`/p/${scene.share_slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs uppercase tracking-widest px-4 py-1.5 border border-olive-success text-olive-success rounded hover:bg-olive-success/10 transition-colors"
            >
              View Live →
            </a>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* LEFT: Stage list form */}
        <aside className="w-80 border-r border-steel-border bg-white flex flex-col overflow-y-auto">
          <div className="p-4 border-b border-steel-border flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-graphite-muted">
              Stages ({fields.length})
            </span>
            <button
              type="button"
              onClick={() => append({ title: `Stage ${fields.length + 1}`, description: '', color: '#A67C3D', presenter_notes: '' })}
              className="font-mono text-xs text-brass hover:underline uppercase"
            >
              + Add Stage
            </button>
          </div>

          <div className="flex-1 p-4 space-y-3">
            {fields.map((field, idx) => (
              <div
                key={field.id}
                onClick={() => setActiveIdx(idx)}
                className={`p-3 rounded border cursor-pointer transition-all ${
                  activeIdx === idx
                    ? 'border-brass bg-brass/5 shadow-sm'
                    : 'border-steel-border hover:border-graphite-muted'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-semibold text-brass">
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
                      className="font-mono text-xs text-graphite-muted hover:text-oxide-red"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <input
                  {...register(`stages.${idx}.title` as const)}
                  placeholder="Stage Title"
                  className="w-full font-display text-sm font-semibold border-b border-transparent focus:border-brass focus:outline-none bg-transparent"
                />
                <textarea
                  {...register(`stages.${idx}.description` as const)}
                  placeholder="Description..."
                  rows={2}
                  className="w-full mt-2 font-body text-xs text-graphite-muted border-none focus:ring-0 bg-transparent resize-none p-0"
                />
              </div>
            ))}
          </div>
        </aside>

        {/* RIGHT: 3D Canvas Preview */}
        <main className="flex-1 flex flex-col bg-blueprint-ink relative">
          <div className="flex-1 relative">
            <CanvasErrorBoundary fallback={<div className="grid h-full place-items-center font-mono text-xs uppercase tracking-widest text-chalk-line/60">Preview unavailable</div>}>
              <LivePreview stageCount={fields.length} activeIdx={activeIdx} />
            </CanvasErrorBoundary>
          </div>
          <div className="px-4 pb-3 flex items-center justify-between border-t border-chalk-line/10 bg-blueprint-ink/80 py-2">
            <span className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest">
              STAGE {String(activeIdx + 1).padStart(2, '0')} / {String(fields.length).padStart(2, '0')}
            </span>
            <span className="font-mono text-xs text-brass uppercase tracking-widest">
              Topology: {selectedTemplate.replace(/_/g, ' ')}
            </span>
          </div>
        </main>
      </div>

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
      {showXRMode && (
        <XRScene
          sceneConfig={{
            title: scene?.title || 'Architecture Spec',
            nodes: [],
            edges: [],
            stages: fields as any,
          }}
          onClose={() => setShowXRMode(false)}
        />
      )}
      <AISceneGeneratorModal
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        projectId={id}
        onSceneCreated={(proj) => {
          qc.invalidateQueries({ queryKey: ['scene', id] })
        }}
      />
    </div>
  )
}
