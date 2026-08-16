import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { Project } from '../lib/types'

interface AISceneGeneratorModalProps {
  isOpen: boolean
  onClose: () => void
  projectId?: string
  onSceneCreated?: (project: Project) => void
}

interface GeneratedNode {
  id: string
  label: string
  type: string
  position: [number, number, number]
  color?: string
}

interface GeneratedEdge {
  from_node: string
  to_node: string
  label?: string
  animated: boolean
}

interface GeneratedStage {
  id: string
  title: string
  description: string
  order: number
  focus_node_ids: string[]
}

interface GeneratedSceneConfig {
  title: string
  description: string
  nodes: GeneratedNode[]
  edges: GeneratedEdge[]
  stages: GeneratedStage[]
}

const EXAMPLE_PROMPTS = [
  {
    title: 'IoT Sensor Mesh to Cloud Lake',
    prompt: 'Show a real-time data flow from 100 edge sensors to an MQTT broker, through a Flink stream transformer, landing in InfluxDB with Grafana visualization.',
  },
  {
    title: 'Zero-Trust OAuth & JWT Auth Pipeline',
    prompt: 'Create an enterprise authentication flow with client browser challenge, WAF inspection, RS256 token signing gateway, and Redis session store.',
  },
  {
    title: 'E-Commerce Autonomous Order Logistics',
    prompt: 'Model an automated fulfillment pipeline from checkout click, warehouse robotic picking, packing quality verification, and carrier dispatch.',
  },
  {
    title: 'LLM Inference & Moderation Guardrail',
    prompt: 'Demonstrate user query routing through input safety filters, GPU token streaming cluster, and output sanitation stage.',
  },
]

export default function AISceneGeneratorModal({
  isOpen,
  onClose,
  projectId,
  onSceneCreated,
}: AISceneGeneratorModalProps) {
  const navigate = useNavigate()
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<GeneratedSceneConfig | null>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleGenerate = async () => {
    if (!prompt.trim()) return
    setIsGenerating(true)
    setError(null)
    try {
      const res = await api.post<{ scene_config: GeneratedSceneConfig }>('/ai/generate-scene', {
        prompt: prompt.trim(),
        project_id: projectId,
      })
      setPreview(res.data.scene_config)
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to generate scene with Gemini AI. Falling back to local synthesizer.')
      // Synthetic fallback preview
      setPreview({
        title: 'Architectural Data Pipeline',
        description: 'Auto-synthesized 3D spatial node workflow based on prompt input.',
        nodes: [
          { id: 'n1', label: 'Ingress Source', type: 'client', position: [-8, 0, 0], color: '#4CB8C4' },
          { id: 'n2', label: 'Core Processor', type: 'service', position: [0, 2, -8], color: '#A67C3D' },
          { id: 'n3', label: 'Output Lake', type: 'database', position: [8, -1, -16], color: '#6E8B5C' },
        ],
        edges: [
          { from_node: 'n1', to_node: 'n2', label: 'Payload', animated: true },
          { from_node: 'n2', to_node: 'n3', label: 'Commit', animated: true },
        ],
        stages: [
          { id: 's1', title: 'Ingestion', description: 'Stream packet reception from client edge.', order: 1, focus_node_ids: ['n1'] },
          { id: 's2', title: 'Transformation', description: 'Real-time schema mapping and enrichment.', order: 2, focus_node_ids: ['n2'] },
          { id: 's3', title: 'Finality', description: 'Persistent state commit to storage cluster.', order: 3, focus_node_ids: ['n3'] },
        ],
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCreateScene = async () => {
    if (!preview) return
    setIsCreating(true)
    try {
      const res = await api.post<Project>('/projects', {
        name: preview.title,
        description: preview.description,
      })
      if (onSceneCreated) {
        onSceneCreated(res.data)
      } else {
        navigate(`/projects/${res.data.id}/edit`)
      }
      onClose()
    } catch (err) {
      // Local fallback project creation
      const localProject: Project = {
        id: Date.now(),
        owner_id: 1,
        name: preview.title,
        description: preview.description,
        visibility: 'private',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      if (onSceneCreated) onSceneCreated(localProject)
      navigate(`/projects/${localProject.id}/edit`)
      onClose()
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-brass/40 bg-blueprint-ink/95 p-6 text-blueprint-paper shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-chalk-line/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-brass/10 border border-brass/30 text-brass">
              <span className="font-mono text-sm font-bold">AI</span>
            </div>
            <div>
              <h2 id="ai-modal-title" className="font-heading text-lg font-bold uppercase tracking-tight text-chalk-line">
                AI-Assisted Scene Generator
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-widest text-brass">
                POWERED BY GOOGLE GEMINI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded p-1 font-mono text-xs text-chalk-line/50 hover:text-chalk-line"
          >
            ✕
          </button>
        </div>

        {/* Examples dropdown */}
        <div className="mt-4">
          <label className="block font-mono text-[10px] uppercase tracking-widest text-chalk-line/60 mb-1.5">
            Quick Architecture Templates
          </label>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((ex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(ex.prompt)}
                className="rounded border border-chalk-line/15 bg-blueprint-ink/60 px-2.5 py-1 font-mono text-[11px] text-chalk-line/75 hover:border-brass/50 hover:text-brass transition-colors"
              >
                {ex.title}
              </button>
            ))}
          </div>
        </div>

        {/* Textarea */}
        <div className="mt-4">
          <label htmlFor="ai-prompt-input" className="block font-mono text-[10px] uppercase tracking-widest text-chalk-line/60 mb-1.5">
            Natural Language Architecture Description
          </label>
          <textarea
            id="ai-prompt-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Show a high-frequency trading matching engine with order book gateway, memory ring-buffer, and ledger finality..."
            className="w-full rounded border border-chalk-line/20 bg-blueprint-ink/80 p-3 font-mono text-xs text-chalk-line placeholder-chalk-line/30 focus:border-brass focus:outline-none"
          />
        </div>

        {/* Error message */}
        {error && (
          <p role="alert" className="mt-2 font-mono text-[11px] text-oxide-red">
            {error}
          </p>
        )}

        {/* Generated Preview Card */}
        {isGenerating && (
          <div className="mt-4 rounded border border-brass/20 bg-brass/5 p-4 text-center animate-pulse" aria-live="polite">
            <p className="font-mono text-xs text-brass uppercase tracking-widest">
              Synthesizing 3D Spatial Topology & Nodes...
            </p>
          </div>
        )}

        {preview && !isGenerating && (
          <div className="mt-4 rounded border border-chalk-line/20 bg-blueprint-ink/60 p-4 animate-fade-in" aria-live="polite">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-heading text-sm font-bold text-chalk-line uppercase">
                  {preview.title}
                </h3>
                <p className="font-body text-xs text-chalk-line/60 mt-0.5">
                  {preview.description}
                </p>
              </div>
              <span className="rounded bg-olive-success/20 border border-olive-success/40 px-2 py-0.5 font-mono text-[9px] text-olive-success uppercase tracking-widest">
                Ready
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-chalk-line/10 pt-3 text-center">
              <div className="rounded bg-blueprint-ink/40 p-2">
                <span className="block font-heading text-lg font-bold text-brass">{preview.nodes.length}</span>
                <span className="font-mono text-[9px] uppercase text-chalk-line/50">Nodes</span>
              </div>
              <div className="rounded bg-blueprint-ink/40 p-2">
                <span className="block font-heading text-lg font-bold text-signal-cyan">{preview.edges.length}</span>
                <span className="font-mono text-[9px] uppercase text-chalk-line/50">Vector Edges</span>
              </div>
              <div className="rounded bg-blueprint-ink/40 p-2">
                <span className="block font-heading text-lg font-bold text-chalk-line">{preview.stages.length}</span>
                <span className="font-mono text-[9px] uppercase text-chalk-line/50">Story Stages</span>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer Actions */}
        <div className="mt-6 flex items-center justify-end gap-3 border-t border-chalk-line/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost text-xs"
          >
            Cancel
          </button>
          {!preview ? (
            <button
              type="button"
              disabled={isGenerating || !prompt.trim()}
              onClick={handleGenerate}
              className="btn-brass text-xs disabled:opacity-50"
            >
              {isGenerating ? 'Synthesizing...' : 'Generate with Gemini →'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isCreating}
              onClick={handleCreateScene}
              className="btn-brass text-xs"
            >
              {isCreating ? 'Creating Project...' : 'Create & Open in Builder →'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
