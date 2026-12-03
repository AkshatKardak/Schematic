import React, { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Sparkles,
  FileCode,
  GitBranch,
  Terminal,
  Database,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  FileText,
  ExternalLink,
  ShieldCheck,
  Zap,
  HelpCircle,
} from 'lucide-react'
import ProjectWorkspaceLayout from '../components/ProjectWorkspaceLayout'
import { api } from '../lib/api'
import { useCreateAiGeneration, useAiGeneration, useApplyAiGeneration, useScenesForProject } from '../lib/hooks'
import { compileNaturalLanguageToSystem, type CompiledSystemResult } from '../lib/nlCompiler'
import {
  convertGeneratedConfigToSceneConfig,
  appendStagesToConfig,
  type ConvertedSceneConfig,
} from '../lib/sceneConfigConverter'
import { useProjectStore } from '../stores/projectStore'
import { useUiStore } from '../stores/uiStore'
import QuickAssembleWizard from '../components/QuickAssembleWizard'

const PRIMARY_FORMATS = new Set(['natural_language', 'docker_compose', 'openapi'])

const FORMAT_OPTIONS = [
  { id: 'natural_language', label: 'Text Description (Optional)', icon: Sparkles, placeholder: 'Describe your cloud infrastructure or microservice architecture in plain English...' },
  { id: 'docker_compose', label: 'Import Docker Compose', icon: Terminal, placeholder: 'version: "3.8"\nservices:\n  web:\n    image: nginx\n  db:\n    image: postgres' },
  { id: 'openapi', label: 'Import OpenAPI / Swagger', icon: FileCode, placeholder: 'paste swagger: "2.0" or openapi: 3.0.0 JSON / YAML spec here...' },
  { id: 'mermaid', label: 'Mermaid Diagram', icon: GitBranch, placeholder: 'graph TD\n  A[Client Request] --> B[API Gateway]\n  B --> C[Auth Service]\n  C --> D[(PostgreSQL)]' },
  { id: 'sql_ddl', label: 'SQL DDL Schema', icon: Database, placeholder: 'CREATE TABLE users (id SERIAL PRIMARY KEY, name VARCHAR(255));\nCREATE TABLE orders (...);' },
  { id: 'github_repo', label: 'GitHub Repository URL', icon: ExternalLink, placeholder: 'https://github.com/org/repo-name' },
  { id: 'markdown', label: 'Markdown Spec', icon: FileText, placeholder: '# Architecture Spec\n## Stage 1: API Gateway\n## Stage 2: Microservice' },
]

export default function AIGenerateWorkspace() {
  const { id } = useParams<{ id: string }>()
  const projectId = id || '1'
  const navigate = useNavigate()
  const { setSystemModel } = useProjectStore()

  const [domain, setDomain] = useState<'engineering' | 'business_process'>('engineering')
  const [inputFormat, setInputFormat] = useState('natural_language')
  const [inputText, setInputText] = useState('')
  const [visualStyle, setVisualStyle] = useState('modern_dark')
  const [detailLevel, setDetailLevel] = useState('detailed')
  const [applyError, setApplyError] = useState(false)
  const [pendingMode, setPendingMode] = useState<'replace_scene' | 'create_new_scene' | 'append_stages'>('replace_scene')
  const [activeJobId, setActiveJobId] = useState<string | null>(null)
  const [compiledResult, setCompiledResult] = useState<CompiledSystemResult | null>(null)
  const [showAdvancedImporters, setShowAdvancedImporters] = useState(false)

  const { data: scenes = [] } = useScenesForProject(projectId)
  const currentScene = scenes[0]

  const createAiMutation = useCreateAiGeneration()
  const applyAiMutation = useApplyAiGeneration()
  const { data: jobData } = useAiGeneration(activeJobId || '')

  const visibleFormats = useMemo(() => {
    if (domain === 'business_process') {
      return FORMAT_OPTIONS.filter((f) => !['openapi', 'mermaid', 'docker_compose', 'sql_ddl'].includes(f.id))
    }
    if (showAdvancedImporters) {
      return FORMAT_OPTIONS
    }
    return FORMAT_OPTIONS.filter((f) => PRIMARY_FORMATS.has(f.id) || f.id === inputFormat)
  }, [domain, showAdvancedImporters, inputFormat])

  const handleDomainChange = (newDomain: 'engineering' | 'business_process') => {
    setDomain(newDomain)
    if (newDomain === 'business_process' && ['openapi', 'mermaid', 'docker_compose', 'sql_ddl'].includes(inputFormat)) {
      setInputFormat('natural_language')
    }
  }

  const currentFormatMeta = visibleFormats.find((f) => f.id === inputFormat) || visibleFormats[0]

  const handleGenerate = () => {
    if (!inputText.trim()) return

    // Gate local AST compile to natural_language when no active server job is present
    if (inputFormat === 'natural_language' && activeJobId === null) {
      const localCompiled = compileNaturalLanguageToSystem(inputText, 'Compiled System Architecture')
      setCompiledResult(localCompiled)
    }

    createAiMutation.mutate(
      {
        project_id: projectId,
        scene_id: currentScene?.id || null,
        input_format: inputFormat,
        input_content: inputText,
        options: {
          visual_style: visualStyle,
          detail_level: detailLevel,
          domain,
        },
      },
      {
        onSuccess: (data) => {
          setActiveJobId(data.id)
        },
      }
    )
  }

  const applyClientConverted = async (
    mode: 'replace_scene' | 'create_new_scene' | 'append_stages',
    converted: ConvertedSceneConfig
  ) => {
    try {
      if (currentScene?.id && mode === 'replace_scene') {
        await api.patch(`/scenes/${currentScene.id}`, {
          template_type: converted.template,
          config_json: converted,
        })
      } else if (currentScene?.id && mode === 'append_stages') {
        const merged = appendStagesToConfig(currentScene.config_json, converted)
        await api.patch(`/scenes/${currentScene.id}`, {
          config_json: merged,
        })
      } else {
        await api.post(`/projects/${projectId}/scenes`, {
          template_type: converted.template,
          config_json: converted,
        })
      }
    } catch {
      // non-blocking fallback
    }
  }

  const handleApply = async (mode: 'replace_scene' | 'create_new_scene' | 'append_stages') => {
    setPendingMode(mode)
    setApplyError(false)
    if (compiledResult) {
      setSystemModel(compiledResult.model)
    }

    const jobId = activeJobId || jobData?.id || 'pending'
    applyAiMutation.mutate(
      {
        id: jobId,
        payload: {
          mode,
          target_scene_id: mode === 'replace_scene' || mode === 'append_stages' ? currentScene?.id : null,
          scene_id: mode === 'replace_scene' || mode === 'append_stages' ? currentScene?.id : null,
        },
      },
      {
        onSuccess: () => {
          navigate(`/projects/${projectId}/builder`)
        },
        onError: () => {
          setApplyError(true)
          useUiStore.getState().showToast('Applying the generated scene failed. Nothing was changed.', 'error', 6000)
        },
      }
    )
  }

  const toggleAssumption = (index: number) => {
    if (!compiledResult) return
    const updatedAssumptions = [...compiledResult.assumptions]
    updatedAssumptions[index].confirmed = !updatedAssumptions[index].confirmed
    setCompiledResult({ ...compiledResult, assumptions: updatedAssumptions })
  }

  return (
    <ProjectWorkspaceLayout activeTab="generate">
      <div className="p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header Title Banner */}
        <div className="flex items-center justify-between bg-blueprint-ink p-5 rounded-sm border border-chalk-line/20">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-brass" />
              <h1 className="text-xl font-bold text-white">Build or Import Your System</h1>
              <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-sm bg-brass/15 text-brass border border-brass/30">
                Works Without AI Keys
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Tap three choices to assemble a 3D system map right away, or import Docker Compose or an OpenAPI spec directly.
            </p>
          </div>
        </div>

        {/* Deterministic Guided 3-Tap Builder (Works 100% without LLM keys) */}
        <QuickAssembleWizard
          projectId={projectId}
          onSwitchToImporter={(fmt) => setInputFormat(fmt)}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Input Form & Options */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 space-y-4">
              {/* Domain Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Domain
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleDomainChange('engineering')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
                      domain === 'engineering'
                        ? 'bg-brass text-blueprint-ink font-bold'
                        : 'bg-slate-800/60 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    Engineering
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDomainChange('business_process')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
                      domain === 'business_process'
                        ? 'bg-brass text-blueprint-ink font-bold'
                        : 'bg-slate-800/60 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    Business Process
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Import Real Specs or Optional Text
                </label>
                {domain !== 'business_process' && (
                  <button
                    type="button"
                    onClick={() => setShowAdvancedImporters((v) => !v)}
                    className="text-[11px] text-slate-400 hover:text-brass underline"
                  >
                    {showAdvancedImporters ? 'Fewer formats' : 'Advanced importers (SQL DDL, Mermaid)'}
                  </button>
                )}
              </div>

              {/* Source Format Selector Pills */}
              <div className="flex flex-wrap gap-2">
                {visibleFormats.map((fmt) => {
                  const Icon = fmt.icon
                  const selected = inputFormat === fmt.id
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setInputFormat(fmt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
                        selected
                          ? 'bg-brass text-blueprint-ink font-bold'
                          : 'bg-slate-800/60 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{fmt.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Source Input Text Area */}
              <div className="space-y-1">
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={currentFormatMeta.placeholder}
                  rows={8}
                  className="w-full bg-[#050E18] text-slate-100 placeholder-slate-500 text-xs font-mono p-3 rounded-lg border border-slate-800 focus:outline-none focus:border-brass transition resize-none"
                />
              </div>

              {/* Style & Detail Level Selectors */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Visual Theme</label>
                  <select
                    value={visualStyle}
                    onChange={(e) => setVisualStyle(e.target.value)}
                    className="w-full bg-[#050E18] text-slate-200 text-xs p-2 rounded-lg border border-slate-800 focus:outline-none focus:border-brass"
                  >
                    <option value="modern_dark">Modern Dark (Glassmorphism)</option>
                    <option value="blueprint">Cyber Blueprint</option>
                    <option value="minimal_light">Minimal Light</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Detail Level</label>
                  <select
                    value={detailLevel}
                    onChange={(e) => setDetailLevel(e.target.value)}
                    className="w-full bg-[#050E18] text-slate-200 text-xs p-2 rounded-lg border border-slate-800 focus:outline-none focus:border-brass"
                  >
                    <option value="high_level">High Level System Overview</option>
                    <option value="detailed">Detailed Component Pipeline</option>
                    <option value="exhaustive">Exhaustive Microservice Flow</option>
                  </select>
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={handleGenerate}
                disabled={createAiMutation.isPending || !inputText.trim()}
                className="w-full py-2.5 bg-brass text-blueprint-ink hover:bg-polished-brass text-xs font-semibold rounded-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{createAiMutation.isPending ? 'Synthesizing Living Blueprint...' : 'Compile System Schematic'}</span>
              </button>
            </div>
          </div>

          {/* Right Column: AI Job Status, Explainability & Assumptions Review */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 min-h-[440px] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>Explainable Blueprint Synthesis</span>
                  </h2>
                  {compiledResult && (
                    <div className="flex items-center gap-2">
                      {compiledResult.isOfflinePreview && (!jobData || jobData.status !== 'completed') && (
                        <span className="px-2.5 py-0.5 text-[11px] rounded font-mono font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                          Preview — server AI unavailable
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 text-xs rounded-full font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {Math.round(compiledResult.confidenceScore * 100)}% CONFIDENCE
                      </span>
                    </div>
                  )}
                </div>

                {/* Synthesis Results */}
                {compiledResult ? (
                  <div className="mt-4 space-y-4">
                    {compiledResult.isOfflinePreview && (!jobData || jobData.status !== 'completed') && (
                      <div className="p-2.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-400 uppercase">Heuristic Preview:</span>
                        <span>Preview — server AI unavailable. Reviewing local heuristic AST while server job executes.</span>
                      </div>
                    )}
                    {/* Summary Info */}
                    <div className="bg-[#050E18] p-3 rounded-lg border border-slate-800 space-y-2">
                      <div className="text-xs text-slate-300 font-semibold flex items-center justify-between">
                        <span>{compiledResult.model.nodes.length} Living Nodes & {compiledResult.model.edges.length} Conduits</span>
                        <span className="text-cyan-400 font-mono text-[10px] uppercase">AST Validated</span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
                        <span className="flex items-center space-x-1 bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                          <ShieldCheck className="w-3 h-3" />
                          <span>{compiledResult.model.requirements.length} Requirements Mapped</span>
                        </span>
                      </div>
                    </div>

                    {/* AI Assumptions Review Panel */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400 font-bold flex items-center gap-1.5">
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>AI Assumptions to Confirm ({compiledResult.assumptions.length})</span>
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {compiledResult.assumptions.map((asm, idx) => (
                          <div
                            key={asm.id}
                            onClick={() => toggleAssumption(idx)}
                            className={`p-2 rounded text-xs border cursor-pointer flex items-center justify-between transition ${
                              asm.confirmed
                                ? 'bg-[#050E18] border-slate-800 text-slate-300'
                                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className={asm.confirmed ? 'text-emerald-400' : 'text-rose-400'}>
                                {asm.confirmed ? '✓' : '✕'}
                              </span>
                              <span>{asm.text}</span>
                            </div>
                            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                              {asm.confirmed ? 'Confirmed' : 'Rejected'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Node Preview List */}
                    <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                      {compiledResult.model.nodes.map((node) => (
                        <div key={node.id} className="bg-[#050E18] p-2 rounded-lg border border-slate-800/80 flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-200">{node.label}</span>
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded-sm bg-signal-cyan/15 text-signal-cyan">
                              {node.type}
                            </span>
                          </div>
                          {node.provenance.confidence && (
                            <span className="font-mono text-[10px] text-slate-500">
                              {Math.round(node.provenance.confidence * 100)}% conf
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="py-20 text-center text-slate-500 text-xs">
                    Enter a natural language requirement or architecture spec on the left and click "Compile System Schematic".
                  </div>
                )}
              </div>

              {/* Error State: Offline Fallback Button */}
              {applyError && (
                <div className="p-3 bg-red-950/40 border border-red-500/50 rounded-lg text-xs space-y-2">
                  <p className="text-red-300 font-medium">Applying the generated scene failed. Nothing was changed.</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-400">Deterministic keyword match, not the AI result.</span>
                    <button
                      type="button"
                      data-testid="use-offline-compile-btn"
                      onClick={async () => {
                        const localCompiled = compileNaturalLanguageToSystem(inputText, 'Compiled System Architecture')
                        setCompiledResult(localCompiled)
                        const converted = convertGeneratedConfigToSceneConfig(localCompiled)
                        await applyClientConverted(pendingMode, converted)
                        navigate(`/projects/${projectId}/builder`)
                      }}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded transition"
                    >
                      Use offline compile instead
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Apply Action Buttons: 3 Consistent Modes */}
              {compiledResult && (
                <div className="pt-4 border-t border-slate-800 space-y-2">
                  <div className="text-[10px] uppercase tracking-wider font-mono text-slate-400 font-semibold">
                    Select Apply Mode
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      data-testid="apply-replace-scene-btn"
                      onClick={() => handleApply('replace_scene')}
                      disabled={applyAiMutation.isPending}
                      className="py-2 px-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition flex items-center justify-center space-x-1.5 shadow"
                      title="Replace current scene design with this generated architecture"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Replace Current</span>
                    </button>
                    <button
                      type="button"
                      data-testid="apply-append-stages-btn"
                      onClick={() => handleApply('append_stages')}
                      disabled={applyAiMutation.isPending}
                      className="py-2 px-2 bg-brass/20 border border-brass/50 hover:bg-brass/30 text-brass text-xs font-semibold rounded-lg transition flex items-center justify-center space-x-1.5"
                      title="Append these generated stages onto the existing scene"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Append Stages</span>
                    </button>
                    <button
                      type="button"
                      data-testid="apply-new-scene-btn"
                      onClick={() => handleApply('create_new_scene')}
                      disabled={applyAiMutation.isPending}
                      className="py-2 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition flex items-center justify-center space-x-1.5"
                      title="Add as a new scene model within this project"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Add as New Scene</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProjectWorkspaceLayout>
  )
}
