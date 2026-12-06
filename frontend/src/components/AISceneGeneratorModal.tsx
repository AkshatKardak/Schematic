import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useUIStore } from '../stores/uiStore'
import type { Project } from '../lib/types'
import {
  convertGeneratedConfigToSceneConfig,
  appendStagesToConfig,
} from '../lib/sceneConfigConverter'

export interface AISceneGeneratorModalProps {
  isOpen: boolean
  onClose: () => void
  projectId?: string
  sceneId?: string
  onSceneCreated?: (project?: Project, scene?: any) => void
  onApplied?: (scene: any) => void
}

interface GeneratedNode {
  id: string
  label: string
  type: string
  position?: [number, number, number]
  color?: string
}

interface GeneratedEdge {
  from_node: string
  to_node: string
  label?: string
  animated?: boolean
}

interface GeneratedStage {
  id: string
  title: string
  description: string
  order?: number
  focus_node_ids?: string[]
}

export interface GeneratedSceneConfig {
  title: string
  description: string
  nodes: GeneratedNode[]
  edges: GeneratedEdge[]
  stages: GeneratedStage[]
  template?: string
}

const STORY_EXAMPLE_PROMPTS = [
  {
    title: 'Dinner Delivery to Your Door',
    prompt: 'How a dinner delivery goes from hungry diner to restaurant kitchen to driver at the door.',
  },
  {
    title: 'Family Clinic Booking',
    prompt: 'How a patient books a morning clinic appointment, gets reminded, and checks in.',
  },
  {
    title: 'Online Boutique Orders',
    prompt: 'How an online store holds stock, charges a card safely, and ships a box.',
  },
  {
    title: 'Team Purchase Approvals',
    prompt: 'How a team request gets reviewed, signed off by a manager, and paid.',
  },
]

const EXPERT_EXAMPLE_PROMPTS = [
  {
    title: 'IoT Sensor Mesh to Cloud Lake',
    prompt: 'Show a real-time data flow from 100 edge sensors to an MQTT broker, through a Flink stream transformer, landing in InfluxDB with Grafana visualization.',
  },
  {
    title: 'Zero-Trust OAuth & JWT Auth Pipeline',
    prompt: 'Create an enterprise authentication flow with client browser challenge, WAF inspection, RS256 token signing gateway, and Redis session store.',
  },
]

export default function AISceneGeneratorModal({
  isOpen,
  onClose,
  projectId,
  sceneId,
  onSceneCreated,
  onApplied,
}: AISceneGeneratorModalProps) {
  const navigate = useNavigate()
  const expertView = useUIStore((s) => s.expertView)
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null)
  const [preview, setPreview] = useState<GeneratedSceneConfig | null>(null)
  const [applyMode, setApplyMode] = useState<'replace_scene' | 'append_stages' | 'create_new_scene'>('replace_scene')
  const [activeSceneId, setActiveSceneId] = useState<string | null>(sceneId || null)

  // Track / resolve active scene id when inside a project context
  useEffect(() => {
    if (sceneId) {
      setActiveSceneId(sceneId)
    } else if (projectId && isOpen) {
      api
        .get(`/projects/${projectId}/scenes`)
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : []
          if (list.length > 0) {
            setActiveSceneId(list[0].id)
          } else {
            setActiveSceneId(null)
          }
        })
        .catch(() => {
          setActiveSceneId(null)
        })
    }
  }, [projectId, sceneId, isOpen])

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
    setFallbackNotice(null)
    try {
      const res = await api.post<{
        scene_config: GeneratedSceneConfig
        used_fallback?: boolean
        notice?: string | null
      }>('/ai/generate-scene', {
        prompt: prompt.trim(),
        project_id: projectId,
        expert_mode: expertView,
      })
      setPreview(res.data.scene_config)
      if (res.data.used_fallback && res.data.notice) {
        setFallbackNotice(res.data.notice)
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || null)
      setFallbackNotice('Made with the backup helper')
      // Local fallback preview
      setPreview({
        title: 'Your Visual Story',
        description: 'Step-by-step story built cleanly from your description.',
        nodes: [
          { id: 'n1', label: 'Person Starts', type: 'person', position: [-8, 0, 0], color: '#4CB8C4' },
          { id: 'n2', label: 'Helper Checks', type: 'brain', position: [0, 2, -8], color: '#A67C3D' },
          { id: 'n3', label: 'Record Vault', type: 'vault', position: [8, -1, -16], color: '#6E8B5C' },
        ],
        edges: [
          { from_node: 'n1', to_node: 'n2', label: 'Request', animated: true },
          { from_node: 'n2', to_node: 'n3', label: 'Saved entry', animated: true },
        ],
        stages: [
          { id: 's1', title: 'Starting Step', description: 'A visitor opens the app and submits their request.', order: 1, focus_node_ids: ['n1'] },
          { id: 's2', title: 'Checking Details', description: 'The helper verifies every detail before continuing.', order: 2, focus_node_ids: ['n2'] },
          { id: 's3', title: 'Saving Safely', description: 'Confirmed details are stored neatly in the record book.', order: 3, focus_node_ids: ['n3'] },
        ],
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleApplyScene = async () => {
    if (!preview) return
    setIsApplying(true)
    setError(null)

    try {
      const converted = convertGeneratedConfigToSceneConfig(preview)

      // ── Scenario 1: Inside an existing project (SceneBuilder or project page) ──
      if (projectId) {
        let resultScene: any = null

        if (activeSceneId && applyMode === 'replace_scene') {
          // Replace current scene
          const res = await api.patch(`/scenes/${activeSceneId}`, {
            template_type: converted.template,
            config_json: converted,
          })
          resultScene = res.data
        } else if (activeSceneId && applyMode === 'append_stages') {
          // Append stages to current scene
          let currentConfig: any = null
          try {
            const currentRes = await api.get(`/scenes/${activeSceneId}`)
            currentConfig = currentRes.data?.config_json
          } catch {
            currentConfig = null
          }
          const merged = appendStagesToConfig(currentConfig, converted)
          const res = await api.patch(`/scenes/${activeSceneId}`, {
            config_json: merged,
          })
          resultScene = res.data
        } else {
          // Add as new scene in THAT project (or no scene existed yet)
          const res = await api.post(`/projects/${projectId}/scenes`, {
            template_type: converted.template,
            config_json: converted,
          })
          resultScene = res.data
        }

        if (onApplied) onApplied(resultScene)
        if (onSceneCreated) onSceneCreated(undefined, resultScene)
        onClose()
        return
      }

      // ── Scenario 2: Launched without project context (from Dashboard) ──
      // Requirement 4: create the project AND its scene, then navigate to /projects/{projectId}/edit with the real id
      const projRes = await api.post<Project>('/projects/', {
        name: preview.title || 'AI Generated Architecture',
        description: preview.description || 'System architecture generated by AI',
      })
      const newProject = projRes.data

      const sceneRes = await api.post(`/projects/${newProject.id}/scenes`, {
        template_type: converted.template,
        config_json: converted,
      })
      const newScene = sceneRes.data

      if (onSceneCreated) {
        onSceneCreated(newProject, newScene)
      } else {
        navigate(`/projects/${newProject.id}/edit`)
      }
      onClose()
    } catch (err: any) {
      // Requirement 3: Remove the Date.now() local-project fallback. On failure, show an error and do not navigate.
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          'Failed to apply generated scene to project. Please verify connection and retry.'
      )
    } finally {
      setIsApplying(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-blueprint-ink/70 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] rounded-sm border border-chalk-line/25 bg-blueprint-ink p-6 text-blueprint-paper animate-scale-in"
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
                {expertView ? 'Architecture Generator' : 'Tell a 3D Story'}
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-widest text-brass">
                {expertView ? 'EXPERT TOPOLOGY BUILDER' : 'PLAIN ENGLISH STORY BUILDER'}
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
            {expertView ? 'Quick Architecture Templates' : 'Quick Story Ideas'}
          </label>
          <div className="flex flex-wrap gap-2">
            {(expertView ? EXPERT_EXAMPLE_PROMPTS : STORY_EXAMPLE_PROMPTS).map((ex, idx) => (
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
            {expertView ? 'Technical Specification Prompt' : 'Describe your idea'}
          </label>
          <textarea
            id="ai-prompt-input"
            data-testid="ai-prompt-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              expertView
                ? 'e.g. Multi-region payment service with queue worker and relational ledger...'
                : 'e.g. How a local clinic books morning appointments, reminds patients, and checks them in...'
            }
            className="w-full rounded border border-chalk-line/20 bg-blueprint-ink/80 p-3 font-mono text-xs text-chalk-line placeholder-chalk-line/30 focus:border-brass focus:outline-none"
          />
        </div>

        {/* Notice & Error message */}
        {fallbackNotice && (
          <p className="mt-2 font-mono text-[11px] text-signal-cyan" data-testid="modal-fallback-notice">
            {fallbackNotice}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-2 font-mono text-[11px] text-oxide-red">
            {error}
          </p>
        )}

        {/* Generated Preview Card */}
        {isGenerating && (
          <div className="mt-4 rounded border border-brass/20 bg-brass/5 p-4 text-center animate-pulse" aria-live="polite">
            <p className="font-mono text-xs text-brass uppercase tracking-widest">
              {expertView ? 'Building 3D Topology...' : 'Building Your 3D Story...'}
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
                <span className="font-mono text-[9px] uppercase text-chalk-line/50">
                  {expertView ? 'Nodes' : 'Characters'}
                </span>
              </div>
              <div className="rounded bg-blueprint-ink/40 p-2">
                <span className="block font-heading text-lg font-bold text-signal-cyan">{preview.edges.length}</span>
                <span className="font-mono text-[9px] uppercase text-chalk-line/50">
                  {expertView ? 'Edges' : 'Connections'}
                </span>
              </div>
              <div className="rounded bg-blueprint-ink/40 p-2">
                <span className="block font-heading text-lg font-bold text-chalk-line">{preview.stages.length}</span>
                <span className="font-mono text-[9px] uppercase text-chalk-line/50">
                  {expertView ? 'Stages' : 'Chapters'}
                </span>
              </div>
            </div>

            {/* Apply Mode Selector if inside project context */}
            {projectId && (
              <div className="mt-4 pt-3 border-t border-chalk-line/10 space-y-1.5">
                <label className="block font-mono text-[10px] uppercase tracking-widest text-chalk-line/60">
                  Select Apply Mode
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    data-testid="modal-mode-replace"
                    onClick={() => setApplyMode('replace_scene')}
                    className={`px-2 py-1.5 rounded border text-[11px] font-mono transition-colors text-center ${
                      applyMode === 'replace_scene'
                        ? 'border-brass bg-brass/15 text-brass font-bold shadow-sm'
                        : 'border-chalk-line/15 bg-blueprint-ink/40 text-chalk-line/70 hover:border-chalk-line/30'
                    }`}
                  >
                    Replace Scene
                  </button>
                  <button
                    type="button"
                    data-testid="modal-mode-append"
                    onClick={() => setApplyMode('append_stages')}
                    className={`px-2 py-1.5 rounded border text-[11px] font-mono transition-colors text-center ${
                      applyMode === 'append_stages'
                        ? 'border-brass bg-brass/15 text-brass font-bold shadow-sm'
                        : 'border-chalk-line/15 bg-blueprint-ink/40 text-chalk-line/70 hover:border-chalk-line/30'
                    }`}
                  >
                    Append Stages
                  </button>
                  <button
                    type="button"
                    data-testid="modal-mode-new"
                    onClick={() => setApplyMode('create_new_scene')}
                    className={`px-2 py-1.5 rounded border text-[11px] font-mono transition-colors text-center ${
                      applyMode === 'create_new_scene'
                        ? 'border-brass bg-brass/15 text-brass font-bold shadow-sm'
                        : 'border-chalk-line/15 bg-blueprint-ink/40 text-chalk-line/70 hover:border-chalk-line/30'
                    }`}
                  >
                    Add as New Scene
                  </button>
                </div>
              </div>
            )}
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
              data-testid="generate-btn"
              disabled={isGenerating || !prompt.trim()}
              onClick={handleGenerate}
              className="btn-brass text-xs disabled:opacity-50"
            >
              {isGenerating ? 'Synthesizing...' : 'Generate with Gemini →'}
            </button>
          ) : (
            <button
              type="button"
              data-testid="apply-scene-btn"
              disabled={isApplying}
              onClick={handleApplyScene}
              className="btn-brass text-xs font-bold"
            >
              {isApplying
                ? 'Applying Architecture...'
                : projectId
                ? applyMode === 'replace_scene'
                  ? '✦ Replace Current Scene →'
                  : applyMode === 'append_stages'
                  ? '✦ Append Stages →'
                  : '✦ Add as New Scene →'
                : 'Create Project & Open in Builder →'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
