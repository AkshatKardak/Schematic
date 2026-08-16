import { useMemo, useState } from 'react'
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

const TEMPLATES: TemplateType[] = ['linear_pipeline','hub_spoke','warehouse_grid','branching']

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
      index * spacing - ((count - 1) * spacing) / 2, 0, 0,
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

  const { register, control, formState: { errors } } = useForm<FormData>({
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
    <div className="min-h-screen bg-blueprint-paper flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3 border-b border-steel-border bg-blueprint-paper">
        <button onClick={() => navigate('/dashboard')} className="font-display text-base font-semibold">
          <span className="text-brass">SCH</span><span className="text-graphite-text">EMATIC</span>
        </button>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowDocsModal(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1 bg-white border border-steel-border text-graphite-text rounded hover:bg-blueprint-paper transition-colors"
          >
            Draft from Docs
          </button>
          <button
            onClick={() => setShowHistoryDrawer(true)}
            className="font-mono text-xs uppercase tracking-widest px-3 py-1 bg-white border border-steel-border text-graphite-text rounded hover:bg-blueprint-paper transition-colors"
          >
            History
          </button>
          <HealthScoreBadge health={healthData} isLoading={isHealthLoading} />

          <select
            value={selectedTemplate}
            onChange={e => setSelectedTemplate(e.target.value as TemplateType)}
            className="font-mono text-xs uppercase tracking-widest bg-white border border-steel-border rounded px-2 py-1 text-graphite-text"
          >
            {TEMPLATES.map(t => <option key={t} value={t}>{t.replace('_',' ')}</option>)}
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
            <p className="font-mono text-xs uppercase tracking-widest text-graphite-muted">Stages</p>
            <span className="font-mono text-[10px] text-graphite-muted">{fields.length} items</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {fields.map((field, i) => (
              <div
                key={field.id}
                onClick={() => setActiveIdx(i)}
                className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                  i === activeIdx ? 'border-signal-cyan bg-signal-cyan/5' : 'border-steel-border hover:border-chalk-line'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted">
                    STAGE {String(i + 1).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); remove(i) }}
                    className="font-mono text-[10px] text-oxide-red hover:text-oxide-red/70"
                    aria-label="Remove stage"
                  >
                    ✕
                  </button>
                </div>
                <input
                  {...register(`stages.${i}.title`)}
                  placeholder="Stage title"
                  className="w-full bg-transparent font-body text-sm font-semibold text-graphite-text placeholder-graphite-muted/50 focus:outline-none"
                  onClick={e => e.stopPropagation()}
                />
                {errors.stages?.[i]?.title && (
                  <p className="mt-1 font-mono text-[10px] text-oxide-red">{errors.stages[i]!.title?.message}</p>
                )}
                <textarea
                  {...register(`stages.${i}.description`)}
                  placeholder="Description…"
                  rows={2}
                  className="w-full mt-2 bg-transparent font-body text-xs text-graphite-muted placeholder-graphite-muted/40 resize-none focus:outline-none"
                  onClick={e => e.stopPropagation()}
                />
                <div className="mt-3 pt-2 border-t border-dashed border-steel-border/60">
                  <label className="font-mono text-[10px] uppercase text-graphite-muted block mb-1">
                    Presenter Notes (Private)
                  </label>
                  <textarea
                    {...register(`stages.${i}.presenter_notes`)}
                    placeholder="Private speaker script / talking points..."
                    rows={2}
                    className="w-full font-mono text-[11px] bg-blueprint-paper/40 p-1.5 rounded text-graphite-text border border-steel-border/50 resize-none focus:outline-none"
                    onClick={e => e.stopPropagation()}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-steel-border">
            <button
              type="button"
              onClick={() => append({ title: '', description: '', color: '#A67C3D', presenter_notes: '' })}
              className="w-full font-mono text-xs uppercase tracking-widest py-2 border border-dashed border-steel-border hover:border-brass text-graphite-muted hover:text-brass rounded transition-colors"
            >
              + Add Stage
            </button>
          </div>
        </aside>

        {/* RIGHT: Live 3D preview */}
        <main className="flex-1 flex flex-col">
          <div className="flex-1 relative bg-blueprint-ink m-4 rounded-lg border border-steel-border overflow-hidden">
            <div className="absolute top-2 left-2 w-4 h-4 border-t border-l border-chalk-line/40" />
            <div className="absolute top-2 right-2 w-4 h-4 border-t border-r border-chalk-line/40" />
            <div className="absolute bottom-2 left-2 w-4 h-4 border-b border-l border-chalk-line/40" />
            <div className="absolute bottom-2 right-2 w-4 h-4 border-b border-r border-chalk-line/40" />
            <div className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: 'linear-gradient(rgba(201,214,227,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(201,214,227,0.05) 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />
            <CanvasErrorBoundary fallback={<div className="grid h-full place-items-center font-mono text-xs uppercase tracking-widest text-chalk-line/60">Preview unavailable</div>}>
              <LivePreview stageCount={fields.length} activeIdx={activeIdx} />
            </CanvasErrorBoundary>
          </div>
          <div className="px-4 pb-3 flex items-center gap-4">
            <span className="font-mono text-xs text-graphite-muted uppercase tracking-widest">
              STAGE {String(activeIdx + 1).padStart(2, '0')} / {String(fields.length).padStart(2, '0')}
            </span>
            <span className="font-mono text-xs text-graphite-muted uppercase tracking-widest">
              {selectedTemplate.replace(/_/g,' ')}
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
    </div>
  )
}

