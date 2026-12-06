/**
 * Inspector.tsx — Selection-Driven Architecture Inspector Panel
 * ─────────────────────────────────────────────────────────────
 * When a stage is selected:
 * - Title, description, architectural type, color palette
 * - Presenter notes (private script) & narration audio upload/remove
 * - Incoming and outgoing connections with protocol and add/delete edge
 * - Stage-specific health & radar findings
 * When nothing is selected:
 * - Scene overview, topology, node/edge counts, and actionable health findings
 */

import React, { useEffect, useMemo, useState } from 'react'
import type { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form'
import type { StudioStage } from './studioTypes'
import type { TemplateType, HealthScore, GraphNode } from '../../lib/types'
import type { InferredConnection } from '../../lib/builderAutomation'
import { useUIStore } from '../../stores/uiStore'

interface InspectorProps {
  selectedStageIdx: number | null
  stages: StudioStage[]
  nodes?: Array<Pick<GraphNode, 'id' | 'label'> & { node_type?: string }>
  onDeselect: () => void
  onSelectStage: (idx: number) => void
  connections: InferredConnection[]
  onAddConnection: (from: string | number, to: string | number, protocol: string) => void
  onRemoveConnection: (index: number) => void
  healthData?: HealthScore
  selectedTemplate: TemplateType
  onAutoDescribe: () => void
  // Audio upload
  uploadingAudioIdx: number | null
  onAudioUpload: (idx: number, file?: File) => void
  // Form hooks
  register: UseFormRegister<any>
  setValue: UseFormSetValue<any>
  watch: UseFormWatch<any>
  isOpenMobile?: boolean
  onCloseMobile?: () => void
  className?: string
}

const PROTOCOLS = ['HTTPS', 'gRPC', 'SQL', 'AMQP', 'TCP', 'UDP']
const SWATCHES = ['#4CB8C4', '#A67C3D', '#6E8B5C', '#D97706', '#D9415D', '#C9D6E3']
const TYPES: NonNullable<StudioStage['architectural_type']>[] = [
  'Gateway',
  'Security',
  'Service',
  'Database',
  'Queue',
  'Cache',
]

export const Inspector: React.FC<InspectorProps> = ({
  selectedStageIdx,
  stages,
  nodes = [],
  onDeselect,
  onSelectStage,
  connections = [],
  onAddConnection,
  onRemoveConnection,
  healthData,
  selectedTemplate,
  onAutoDescribe,
  uploadingAudioIdx,
  onAudioUpload,
  register,
  setValue,
  watch,
  isOpenMobile = false,
  onCloseMobile,
  className = '',
}) => {
  const expertView = useUIStore((s) => s.expertView)
  const isSelected = selectedStageIdx !== null && selectedStageIdx >= 0 && selectedStageIdx < stages.length
  const currentStage = isSelected ? stages[selectedStageIdx] : null

  const { nodeById, nodeLabelById, stageNodeIds, sourceNodeId, connectOptions } = useMemo(() => {
    const byId = new Map<string, Pick<GraphNode, 'id' | 'label'> & { node_type?: string }>()
    const labelById = new Map<string, string>()

    nodes.forEach((n) => {
      byId.set(n.id, n)
      labelById.set(n.id, n.label || n.id)
    })

    stages.forEach((s, idx) => {
      const fallback = s.title || `Stage ${idx + 1}`
      if (s.node_id && !labelById.has(s.node_id)) labelById.set(s.node_id, fallback)
      if (s.id && !labelById.has(s.id)) labelById.set(s.id, fallback)
      labelById.set(String(idx), fallback)
    })

    const resolvedIds = new Set<string>()
    if (isSelected && currentStage) {
      if (currentStage.node_id) resolvedIds.add(String(currentStage.node_id))
      if (Array.isArray(currentStage.focus_node_ids)) {
        currentStage.focus_node_ids.forEach((nid) => {
          if (nid) resolvedIds.add(String(nid))
        })
      }
      if (currentStage.id && (byId.has(currentStage.id) || resolvedIds.size === 0)) {
        resolvedIds.add(currentStage.id)
      }
      nodes.forEach((n) => {
        if (n.id === currentStage.id || (currentStage.title && n.label === currentStage.title)) {
          resolvedIds.add(n.id)
        }
      })
    }

    const primaryNodeId =
      currentStage?.node_id ||
      currentStage?.focus_node_ids?.[0] ||
      nodes.find((n) => resolvedIds.has(n.id))?.id ||
      currentStage?.id ||
      (isSelected ? `stage_${selectedStageIdx}` : '')

    const options =
      nodes.length > 0
        ? nodes
            .filter((n) => !(resolvedIds.size === 1 && resolvedIds.has(n.id)) && n.id !== primaryNodeId)
            .map((n) => ({ value: n.id, label: n.label || n.id }))
        : stages
            .map((stg, i) => ({ value: String(i), label: `0${i + 1} ${stg.title}` }))
            .filter((_, i) => i !== selectedStageIdx)

    return {
      nodeById: byId,
      nodeLabelById: labelById,
      stageNodeIds: resolvedIds,
      sourceNodeId: primaryNodeId,
      connectOptions: options,
    }
  }, [nodes, stages, isSelected, currentStage, selectedStageIdx])

  // State for Add Edge form inside Inspector
  const [targetEdgeTarget, setTargetEdgeTarget] = useState<string>('')
  const [edgeProtocol, setEdgeProtocol] = useState<string>('HTTPS')

  useEffect(() => {
    if (connectOptions.length === 0) {
      setTargetEdgeTarget('')
      return
    }
    if (!connectOptions.some((opt) => opt.value === targetEdgeTarget)) {
      setTargetEdgeTarget(connectOptions[0].value)
    }
  }, [connectOptions, targetEdgeTarget])

  // Derive incoming and outgoing connections for the selected stage
  const currentStageId = currentStage?.id || (isSelected ? `stage_${selectedStageIdx}` : '')
  const currentStageTitle = currentStage?.title || ''

  const matchesStageEndpoint = (endpoint: string | number) => {
    if (typeof endpoint === 'string' && stageNodeIds.has(endpoint)) {
      return true
    }
    // legacy stage-keyed scenes
    return (
      endpoint === selectedStageIdx ||
      endpoint === currentStageId ||
      endpoint === currentStageTitle
    )
  }

  const incomingEdges = connections
    .map((c, i) => ({ ...c, originalIndex: i }))
    .filter((c) => matchesStageEndpoint(c.to))

  const outgoingEdges = connections
    .map((c, i) => ({ ...c, originalIndex: i }))
    .filter((c) => matchesStageEndpoint(c.from))

  const totalConduitCount = new Set([
    ...incomingEdges.map((e) => e.originalIndex),
    ...outgoingEdges.map((e) => e.originalIndex),
  ]).size

  const handleCreateEdge = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isSelected || !targetEdgeTarget) return
    if (nodeById.size > 0) {
      if (sourceNodeId === targetEdgeTarget) return
      onAddConnection(sourceNodeId, targetEdgeTarget, edgeProtocol)
      return
    }
    // legacy stage-keyed scenes
    const targetIdx = Number(targetEdgeTarget)
    if (Number.isNaN(targetIdx) || targetIdx === selectedStageIdx) return
    onAddConnection(selectedStageIdx, targetIdx, edgeProtocol)
  }

  return (
    <aside
      className={`w-80 md:w-88 border-l border-chalk-line/15 bg-[#081524] flex flex-col overflow-y-auto select-none z-20 shrink-0 ${className} ${
        isOpenMobile ? 'fixed inset-y-0 right-0 shadow-2xl flex' : 'hidden lg:flex'
      }`}
      data-testid="studio-inspector"
      aria-label="Studio Architecture Inspector"
    >
      {/* Inspector Top Bar */}
      <div className="border-b border-chalk-line/15 bg-[#07121E] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-signal-cyan" />
          <span className="font-mono text-xs uppercase tracking-widest text-chalk-line font-bold">
            {isSelected ? `STAGE 0${(selectedStageIdx || 0) + 1} // INSPECTOR` : 'SCENE // OVERVIEW'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isSelected && (
            <button
              type="button"
              onClick={onDeselect}
              className="font-mono text-[10px] text-chalk-line/50 hover:text-chalk-line uppercase px-2 py-0.5 rounded border border-chalk-line/15 hover:border-chalk-line/35"
              title="Deselect stage (Esc)"
              aria-label="Deselect stage"
            >
              Clear
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden font-mono text-xs text-chalk-line/60 hover:text-white p-1"
              aria-label="Close Inspector drawer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* ── Selection View: Editing Selected Stage ── */}
      {isSelected && currentStage ? (
        <div className="flex-1 p-4 space-y-5 font-mono text-xs">
          {/* Title & Description */}
          <div className="space-y-3">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-chalk-line/50 block mb-1">
                {expertView ? 'Component Name' : 'Step Title'}
              </label>
              <input
                key={`title-${selectedStageIdx}`}
                value={currentStage.title || ''}
                onChange={(e) =>
                  setValue(`stages.${selectedStageIdx}.title`, e.target.value, {
                    shouldDirty: true,
                    shouldTouch: true,
                  })
                }
                placeholder={expertView ? 'Component title' : 'Step title'}
                data-testid="inspector-stage-title"
                className="w-full px-2.5 py-1.5 rounded bg-[#0A1828] border border-chalk-line/20 text-chalk-line font-display text-sm font-semibold focus:border-signal-cyan focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-wider text-chalk-line/50 block mb-1">
                {expertView ? 'Technical Specification' : 'What Happens Here'}
              </label>
              <textarea
                key={`desc-${selectedStageIdx}`}
                value={currentStage.description || ''}
                onChange={(e) =>
                  setValue(`stages.${selectedStageIdx}.description`, e.target.value, {
                    shouldDirty: true,
                    shouldTouch: true,
                  })
                }
                placeholder={
                  expertView
                    ? 'Describe role, SLAs, and data contracts...'
                    : 'One clear sentence about what happens in this step...'
                }
                rows={3}
                data-testid="inspector-stage-description"
                className="w-full px-2.5 py-1.5 rounded bg-[#0A1828] border border-chalk-line/20 text-chalk-line font-body text-xs focus:border-signal-cyan focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Architectural Type Selector (Expert View only) */}
          {expertView && (
            <div>
              <label className="text-[10px] uppercase tracking-wider text-chalk-line/50 block mb-1">
                Component Type
              </label>
              <select
                defaultValue={currentStage.architectural_type || 'Service'}
                onChange={(e) => setValue(`stages.${selectedStageIdx}.architectural_type`, e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-[#0A1828] border border-chalk-line/20 text-chalk-line text-xs font-mono focus:border-signal-cyan focus:outline-none uppercase"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Color Palette Swatches */}
          <div>
            <label className="text-[10px] uppercase tracking-wider text-chalk-line/50 block mb-1.5">
              {expertView ? 'Protocol' : 'Highlight Color'}
            </label>
            <div className="flex items-center gap-2">
              {SWATCHES.map((hex) => {
                const isCurrentColor = watch(`stages.${selectedStageIdx}.color`) === hex
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setValue(`stages.${selectedStageIdx}.color`, hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-6 h-6 rounded-sm border transition-all ${
                      isCurrentColor ? 'border-white scale-110 shadow-lg ring-2 ring-white/30' : 'border-black/50 opacity-80 hover:opacity-100'
                    }`}
                    aria-label={`Select color ${hex}`}
                  />
                )
              })}
            </div>
          </div>

          {/* Presenter Notes (Private — Expert View only) */}
          {expertView && (
            <div className="border-t border-chalk-line/15 pt-3 space-y-1.5">
              <label className="text-[10px] uppercase tracking-wider text-brass font-bold flex items-center gap-1.5">
                <span>🎙</span> Presenter Talking Notes (Private)
              </label>
              <textarea
                key={`notes-${selectedStageIdx}`}
                value={currentStage.presenter_notes || ''}
                onChange={(e) =>
                  setValue(`stages.${selectedStageIdx}.presenter_notes`, e.target.value, {
                    shouldDirty: true,
                    shouldTouch: true,
                  })
                }
                placeholder="Script, talking points, or architectural rationale for presenting this stage..."
                rows={3}
                data-testid="inspector-presenter-notes"
                className="w-full px-2.5 py-1.5 rounded bg-[#0A1828] border border-chalk-line/20 text-chalk-line/90 font-mono text-xs focus:border-brass focus:outline-none resize-none"
              />
            </div>
          )}

          {/* Narration Audio Upload */}
          <div className="border-t border-chalk-line/15 pt-3">
            <div className="flex items-center justify-between bg-[#0A1828] border border-chalk-line/15 rounded p-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm">🔊</span>
                <div>
                  <span className="text-[10px] text-chalk-line uppercase font-bold block">
                    Narration Audio
                  </span>
                  <span className="text-[9px] text-chalk-line/40">
                    MP3 / WAV / WebM voiceover
                  </span>
                </div>
              </div>

              <div>
                {watch(`stages.${selectedStageIdx}.narration_asset_id`) ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-olive-success font-semibold px-2 py-0.5 rounded bg-olive-success/10 border border-olive-success/30">
                      ✓ Attached
                    </span>
                    <button
                      type="button"
                      onClick={() => setValue(`stages.${selectedStageIdx}.narration_asset_id`, null)}
                      className="text-chalk-line/40 hover:text-oxide-red text-xs px-1"
                      title="Remove audio"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer font-mono text-[10px] text-signal-cyan hover:text-cyan-300 border border-signal-cyan/30 px-2.5 py-1 rounded bg-signal-cyan/10 transition-colors uppercase font-bold">
                    {uploadingAudioIdx === selectedStageIdx ? 'Uploading…' : '+ Attach'}
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      disabled={uploadingAudioIdx === selectedStageIdx}
                      onChange={(e) => onAudioUpload(selectedStageIdx, e.target.files?.[0])}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Conduits & Connections Section */}
          <div className="border-t border-chalk-line/15 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-chalk-line/60 font-bold">
                Conduits ({totalConduitCount})
              </span>
            </div>

            {/* Outgoing Edges */}
            <div className="space-y-1.5">
              <span className="text-[9px] text-chalk-line/40 uppercase block">Outbound Routes:</span>
              {outgoingEdges.length === 0 ? (
                <div className="text-[10px] text-chalk-line/40 italic p-1.5 bg-[#06111C] rounded border border-chalk-line/10">
                  No outbound conduits
                </div>
              ) : (
                outgoingEdges.map((e) => {
                  const targetTitle =
                    typeof e.to === 'number'
                      ? stages[e.to]?.title
                      : (nodeLabelById.get(String(e.to)) ?? stages.find((s) => s.id === e.to)?.title ?? String(e.to))
                  return (
                    <div
                      key={`out-${e.originalIndex}`}
                      className="flex items-center justify-between p-2 rounded bg-[#0A1828] border border-chalk-line/15 text-[11px]"
                    >
                      <span
                        title={targetTitle || 'Node'}
                        className="text-chalk-line/85 break-words min-w-0 leading-tight pr-2"
                      >
                        → {targetTitle || 'Node'}
                      </span>
                      <div className="flex items-center gap-2">
                        {expertView && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-signal-cyan/15 text-signal-cyan border border-signal-cyan/30">
                            {e.protocol || 'HTTPS'}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveConnection(e.originalIndex)}
                          className="text-chalk-line/40 hover:text-oxide-red px-1"
                          title="Remove link"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Add Outgoing Edge Inline Form */}
            <form onSubmit={handleCreateEdge} className="pt-2 border-t border-chalk-line/10 space-y-2">
              <span className="text-[9px] text-brass uppercase font-bold block">+ Connect To Node:</span>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Connect To Node"
                  title={connectOptions.find((opt) => opt.value === targetEdgeTarget)?.label || 'Select node'}
                  value={targetEdgeTarget}
                  onChange={(e) => setTargetEdgeTarget(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1 rounded bg-[#0A1828] border border-chalk-line/20 text-chalk-line text-[10px]"
                >
                  {connectOptions.map((opt) => (
                    <option key={`edge-opt-${opt.value}`} value={opt.value} title={opt.label}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {expertView && (
                  <select
                    aria-label="Protocol"
                    value={edgeProtocol}
                    onChange={(e) => setEdgeProtocol(e.target.value)}
                    className="w-[74px] shrink-0 px-1.5 py-1 rounded bg-[#0A1828] border border-chalk-line/20 text-chalk-line text-[10px]"
                  >
                    {PROTOCOLS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <button
                type="submit"
                className="w-full py-1 text-[10px] uppercase tracking-wider font-bold rounded bg-brass text-blueprint-ink hover:bg-polished-brass transition-colors"
              >
                + Add Route
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* ── Non-Selection View: Scene Architecture Overview & Actionable Health Findings ── */
        <div className="flex-1 p-4 space-y-5 font-mono text-xs">
          {/* Scene Topology Stats */}
          <div className="space-y-2.5">
            <span className="text-[10px] uppercase tracking-widest text-chalk-line/40 font-bold block">
              {expertView ? 'CANONICAL METRICS' : 'STORY OVERVIEW'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded bg-[#0A1828] border border-chalk-line/15">
                <span className="text-[9px] text-chalk-line/50 uppercase block">
                  {expertView ? 'Components' : 'Chapters'}
                </span>
                <span className="text-base font-bold text-signal-cyan">
                  {stages.length} {expertView ? 'Nodes' : 'Steps'}
                </span>
              </div>
              <div className="p-2.5 rounded bg-[#0A1828] border border-chalk-line/15">
                <span className="text-[9px] text-chalk-line/50 uppercase block">
                  {expertView ? 'Conduits' : 'Connections'}
                </span>
                <span className="text-base font-bold text-brass">
                  {connections.length} {expertView ? 'Edges' : 'Links'}
                </span>
              </div>
            </div>

            {expertView && (
              <div className="p-2.5 rounded bg-[#0A1828] border border-chalk-line/15">
                <span className="text-[9px] text-chalk-line/50 uppercase block">Topology Pattern</span>
                <span className="text-xs font-bold text-chalk-line uppercase">
                  {selectedTemplate.replace('_', ' ')}
                </span>
              </div>
            )}
          </div>

          {/* Health Score & Findings */}
          <div className="border-t border-chalk-line/15 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-brass font-bold">
                {expertView ? 'ARCHITECTURE HEALTH' : 'STORY CHECK'}
              </span>
              <span className="font-bold text-signal-cyan px-2 py-0.5 rounded bg-signal-cyan/15 border border-signal-cyan/30 text-[11px]">
                {healthData?.score !== undefined ? `${healthData.score}/100` : `${Math.min(95, Math.max(60, stages.length * 15 + 30))}/100`}
              </span>
            </div>

            {/* Incomplete Stage Description Notice */}
            {stages.some((s) => !s.description || s.description.trim().length === 0) ? (
              <div className="p-3 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-[11px]">
                  <span>⚠️</span>
                  <span>{expertView ? 'Missing Technical Specs' : 'Missing Step Captions'}</span>
                </div>
                <p className="text-[10px] text-amber-200/80 leading-relaxed font-body">
                  {stages.filter((s) => !s.description || s.description.trim().length === 0).length}{' '}
                  {expertView
                    ? 'stages are missing technical latency and data contract specs.'
                    : 'steps still need a plain caption explaining what happens.'}
                </p>
                <button
                  type="button"
                  onClick={onAutoDescribe}
                  className="w-full py-1 text-[10px] uppercase tracking-wider font-bold rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 transition-colors"
                >
                  ✦ Auto-Describe All Stages
                </button>
              </div>
            ) : (
              <div className="p-2.5 rounded bg-olive-success/10 border border-olive-success/30 text-olive-success text-[11px] font-semibold flex items-center gap-2">
                <span>✓</span>
                <span>All components specified cleanly</span>
              </div>
            )}

            {/* Actionable Checklist */}
            <div className="space-y-1.5 text-[10px] text-chalk-line/70">
              <span className="uppercase tracking-wider text-chalk-line/40 font-bold block mb-1">
                Health Checklist:
              </span>
              <div className="flex items-center gap-2">
                <span className={stages.length >= 3 ? 'text-olive-success' : 'text-amber-400'}>
                  {stages.length >= 3 ? '✓' : '○'}
                </span>
                <span>Minimum 3 stages for narrative flow</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={connections.length >= 2 ? 'text-olive-success' : 'text-amber-400'}>
                  {connections.length >= 2 ? '✓' : '○'}
                </span>
                <span>Connected message / data conduits</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={stages.some((s) => s.narration_asset_id) ? 'text-olive-success' : 'text-chalk-line/40'}>
                  {stages.some((s) => s.narration_asset_id) ? '✓' : '○'}
                </span>
                <span>Narration audio voice track</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
export default Inspector
