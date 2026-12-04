/**
 * LeftRail.tsx — Collapsible Tabbed Studio Rail
 * ─────────────────────────────────────────────
 * Three tabs: GENERATE · STAGES · ASSETS
 * - Compact One-Box Generator once stages exist
 * - Stage cards with title, description, health status dot, focus, duplicate, delete
 * - Presenter notes & narration moved to Inspector to streamline stage cards
 * - Collapsible with persistent state in localStorage
 */

import React, { useState, useEffect, useRef } from 'react'
import type { UseFieldArrayReturn, UseFormRegister, UseFormWatch } from 'react-hook-form'
import type { LeftRailTab, StudioStage } from './studioTypes'
import { useUIStore } from '../../stores/uiStore'

interface LeftRailProps {
  fields: { id: string }[]
  stages: StudioStage[]
  activeIdx: number
  onSelectStage: (idx: number) => void
  onAddStage: () => void
  onDuplicateStage: (idx: number) => void
  onDeleteStage: (idx: number) => void
  onAutoDescribe: () => void
  // One-Box Generator props
  oneBoxPrompt: string
  setOneBoxPrompt: (p: string) => void
  oneBoxMode: 'prompt' | 'url_spec'
  setOneBoxMode: (m: 'prompt' | 'url_spec') => void
  isOneBoxGenerating: boolean
  onOneBoxGenerate: () => void
  // Form hooks
  register: UseFormRegister<any>
  watch: UseFormWatch<any>
  isCollapsed: boolean
  onToggleCollapse: () => void
  className?: string
}

export const LeftRail: React.FC<LeftRailProps> = ({
  fields,
  stages,
  activeIdx,
  onSelectStage,
  onAddStage,
  onDuplicateStage,
  onDeleteStage,
  onAutoDescribe,
  oneBoxPrompt,
  setOneBoxPrompt,
  oneBoxMode,
  setOneBoxMode,
  isOneBoxGenerating,
  onOneBoxGenerate,
  register,
  watch,
  isCollapsed,
  onToggleCollapse,
  className = '',
}) => {
  const [activeTab, setActiveTab] = useState<LeftRailTab>('stages')
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false)
  const expertView = useUIStore((s) => s.expertView)
  const prevStagesLenRef = useRef(stages.length)

  // Return to Stages tab cleanly once async stages populate
  useEffect(() => {
    const prevLen = prevStagesLenRef.current
    prevStagesLenRef.current = stages.length
    if (prevLen === 0 && stages.length > 0 && activeTab === 'generate') {
      setActiveTab('stages')
    }
  }, [stages.length, activeTab])

  if (isCollapsed) {
    return (
      <aside
        className={`w-12 border-r border-chalk-line/15 bg-[#081524] flex flex-col items-center py-3 select-none z-20 ${className}`}
        aria-label="Collapsed Left Rail"
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          data-testid="expand-left-rail-btn"
          className="p-2 text-chalk-line/60 hover:text-signal-cyan transition-colors rounded hover:bg-chalk-line/10 mb-4"
          aria-label="Expand Left Rail"
          title="Expand Left Rail"
        >
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M6 12l4-4-4-4" />
          </svg>
        </button>

        <div className="flex flex-col gap-3 font-mono text-[10px] text-chalk-line/60">
          <button
            type="button"
            onClick={() => { onToggleCollapse(); setActiveTab('stages') }}
            className={`p-2 rounded hover:text-signal-cyan ${activeTab === 'stages' ? 'text-signal-cyan font-bold' : ''}`}
            title="Stages"
          >
            0{stages.length}
          </button>
          <button
            type="button"
            onClick={() => { onToggleCollapse(); setActiveTab('generate') }}
            className={`p-2 rounded hover:text-brass ${activeTab === 'generate' ? 'text-brass font-bold' : ''}`}
            title="Generate"
          >
            ✦
          </button>
        </div>
      </aside>
    )
  }

  return (
    <aside
      className={`w-80 md:w-88 border-r border-chalk-line/15 bg-[#081524] flex flex-col overflow-hidden select-none z-20 shrink-0 ${className}`}
      aria-label="Studio Left Rail"
    >
      {/* Top Header & Tab Navigation */}
      <div className="border-b border-chalk-line/15 bg-[#07121E]">
        <div className="flex items-center justify-between px-3 py-2 border-b border-chalk-line/10">
          <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-brass font-bold">
            <span className="w-2 h-2 rounded-full bg-brass" />
            <span>ARCH WORKBENCH</span>
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            data-testid="collapse-left-rail-btn"
            className="p-1 rounded text-chalk-line/40 hover:text-chalk-line hover:bg-chalk-line/10 transition-colors"
            aria-label="Collapse Left Rail"
            title="Collapse Left Rail"
          >
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M10 12l-4-4 4-4" />
            </svg>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 p-1 text-[11px] font-mono uppercase tracking-wider text-chalk-line/60">
          <button
            type="button"
            onClick={() => setActiveTab('stages')}
            data-testid="tab-stages-btn"
            className={`py-1.5 rounded-sm transition-all font-semibold text-center ${
              activeTab === 'stages'
                ? 'bg-[#0E2238] text-signal-cyan border border-signal-cyan/30 shadow-sm font-bold'
                : 'hover:text-chalk-line'
            }`}
          >
            {expertView ? `STAGES (${stages.length})` : `CHAPTERS (${stages.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('generate')}
            data-testid="tab-generate-btn"
            className={`py-1.5 rounded-sm transition-all font-semibold text-center ${
              activeTab === 'generate'
                ? 'bg-[#0E2238] text-brass border border-brass/30 shadow-sm font-bold'
                : 'hover:text-chalk-line'
            }`}
          >
            ✦ GENERATE
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('assets')}
            data-testid="tab-assets-btn"
            className={`py-1.5 rounded-sm transition-all font-semibold text-center ${
              activeTab === 'assets'
                ? 'bg-[#0E2238] text-chalk-line border border-chalk-line/30 shadow-sm font-bold'
                : 'hover:text-chalk-line'
            }`}
          >
            ASSETS
          </button>
        </div>
      </div>

      {/* Tab 1: STAGES LIST (Stage-first, Prompt Synthesis demoted behind Advanced) */}
      {activeTab === 'stages' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Action Toolbar above Stages List */}
          <div className="p-3 border-b border-chalk-line/15 flex items-center justify-between bg-[#07121E]">
            <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/60 font-semibold">
              {expertView ? `Stages (${stages.length})` : `Chapters (${stages.length})`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="auto-describe-btn"
                onClick={onAutoDescribe}
                className="font-mono text-[10px] text-signal-cyan hover:text-cyan-300 font-bold uppercase transition-colors flex items-center gap-1"
                title={expertView ? 'Fill missing titles and technical descriptions' : 'Fill missing step captions automatically'}
              >
                <span>✦</span> Auto-Describe
              </button>
              <button
                type="button"
                data-testid="add-stage-btn"
                onClick={onAddStage}
                className="font-mono text-xs text-brass hover:text-polished-brass font-bold uppercase transition-colors"
              >
                {expertView ? '+ Add Stage' : '+ Add Step'}
              </button>
            </div>
          </div>

          {/* Scrollable List of Stage Cards (Notes & Narration moved to Inspector) */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5" role="list" aria-label="Stages List">
            {fields.map((field, idx) => {
              const stg = stages[idx] || (field as any)
              const isCurrent = activeIdx === idx
              const hasDescription = Boolean(stg.description && stg.description.trim().length > 0)

              return (
                <div
                  key={field.id}
                  role="listitem"
                  data-testid={`stage-card-${idx}`}
                  onClick={() => onSelectStage(idx)}
                  className={`p-3 rounded-sm border cursor-pointer transition-all duration-200 group ${
                    isCurrent
                      ? 'border-signal-cyan bg-signal-cyan/15 shadow-[0_0_15px_rgba(76,184,196,0.15)] ring-1 ring-signal-cyan/40'
                      : 'border-chalk-line/15 bg-[#09182A]/70 hover:border-chalk-line/30 hover:bg-[#0A1E34]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brass flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: stg.color || '#4CB8C4' }}
                        />
                        0{idx + 1}
                      </span>
                      {/* Health Indicator Dot */}
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          hasDescription ? 'bg-olive-success' : 'bg-amber-400'
                        }`}
                        title={hasDescription ? 'Step summary ready' : 'Add a short summary'}
                      />
                    </div>

                    {/* Quick Actions (Focus, Duplicate, Delete) */}
                    <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onSelectStage(idx) }}
                        className="font-mono text-[10px] text-chalk-line/50 hover:text-signal-cyan p-0.5"
                        title="Focus in 3D Viewport"
                        aria-label="Focus stage in 3D"
                      >
                        ⛶
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onDuplicateStage(idx) }}
                        className="font-mono text-[10px] text-chalk-line/50 hover:text-brass p-0.5"
                        title="Duplicate Stage"
                        aria-label="Duplicate stage"
                      >
                        ⧉
                      </button>
                      {stages.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (window.confirm(`Delete stage 0${idx + 1}: "${stg.title}"?`)) {
                              onDeleteStage(idx)
                            }
                          }}
                          className="font-mono text-xs text-chalk-line/40 hover:text-oxide-red p-0.5"
                          title="Delete Stage"
                          aria-label="Delete stage"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stage Title Input */}
                  <input
                    {...register(`stages.${idx}.title` as const)}
                    placeholder="Stage Title"
                    defaultValue={stg.title}
                    className="w-full font-display text-xs font-semibold border-b border-chalk-line/10 focus:border-signal-cyan focus:outline-none bg-transparent text-chalk-line pb-0.5"
                  />

                  {/* Stage Description Textarea */}
                  <textarea
                    {...register(`stages.${idx}.description` as const)}
                    placeholder="Stage description..."
                    rows={2}
                    defaultValue={stg.description || ''}
                    className="w-full mt-1.5 font-body text-[11px] text-chalk-line/65 border-none focus:ring-0 bg-transparent resize-none p-0 focus:outline-none leading-relaxed"
                  />
                </div>
              )
            })}
          </div>

          {/* Demoted Advanced Prompt Synthesis Disclosure (closed by default) */}
          <div className="border-t border-chalk-line/15 bg-[#071320]">
            <div className="px-3.5 py-2 flex items-center justify-between">
              <button
                type="button"
                data-testid="left-rail-advanced-toggle"
                aria-expanded={isAdvancedOpen}
                onClick={() => setIsAdvancedOpen((prev) => !prev)}
                className="px-2.5 py-1 rounded border border-slate-700 text-xs text-slate-300 hover:border-brass hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <span>{isAdvancedOpen ? '▼' : '►'}</span>
                <span>{isAdvancedOpen ? 'Hide Advanced' : 'Advanced'}</span>
              </button>
              <span className="font-mono text-[9px] text-chalk-line/40">Prompt synthesis</span>
            </div>

            {isAdvancedOpen && (
              <div className="p-3 border-t border-chalk-line/10 bg-[#06111C] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] text-chalk-line/60 uppercase">
                    {expertView ? 'System Prompt / Spec' : 'Describe Your Idea'}
                  </span>
                  {expertView && (
                    <div className="flex rounded bg-[#0A1624] border border-chalk-line/15 p-0.5">
                      <button
                        type="button"
                        onClick={() => setOneBoxMode('prompt')}
                        className={`px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider rounded font-bold transition-colors ${
                          oneBoxMode === 'prompt' ? 'bg-brass text-blueprint-ink' : 'text-chalk-line/60'
                        }`}
                      >
                        Prompt
                      </button>
                      <button
                        type="button"
                        onClick={() => setOneBoxMode('url_spec')}
                        className={`px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider rounded font-bold transition-colors ${
                          oneBoxMode === 'url_spec' ? 'bg-brass text-blueprint-ink' : 'text-chalk-line/60'
                        }`}
                      >
                        Spec / URL
                      </button>
                    </div>
                  )}
                </div>

                {oneBoxMode === 'prompt' || !expertView ? (
                  <>
                    <textarea
                      data-testid="one-box-prompt-input"
                      value={oneBoxPrompt}
                      onChange={(e) => setOneBoxPrompt(e.target.value)}
                      placeholder={
                        expertView
                          ? 'Describe architecture in one box...'
                          : 'Describe your idea in everyday words...'
                      }
                      rows={2}
                      className="w-full px-2.5 py-1.5 rounded bg-[#0A1624] border border-chalk-line/20 text-chalk-line placeholder:text-chalk-line/30 font-body text-xs focus:border-signal-cyan focus:outline-none resize-none"
                    />
                    <div className="flex flex-wrap gap-1">
                      {(expertView
                        ? ['Event-Driven Streaming', 'Zero-Trust Microservices', 'CQRS']
                        : ['Dinner delivery', 'Clinic booking', 'Online store']
                      ).map((chip) => (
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
                    placeholder="Paste OpenAPI spec or URL (https://...)"
                    rows={2}
                    className="w-full px-2.5 py-1.5 rounded bg-[#0A1624] border border-chalk-line/20 text-chalk-line placeholder:text-chalk-line/30 font-mono text-[10px] focus:border-signal-cyan focus:outline-none resize-none"
                  />
                )}

                <button
                  type="button"
                  data-testid="one-box-generate-btn"
                  disabled={isOneBoxGenerating || !oneBoxPrompt.trim()}
                  onClick={onOneBoxGenerate}
                  className="w-full py-1.5 px-3 rounded font-mono text-[11px] uppercase tracking-widest font-bold bg-signal-cyan text-blueprint-ink hover:bg-signal-cyan/90 disabled:opacity-40 transition-all flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(76,184,196,0.2)]"
                >
                  {isOneBoxGenerating ? 'Building story…' : expertView ? '✦ Generate Scene' : '✦ Build Story'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: FULL GENERATE VIEW */}
      {activeTab === 'generate' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-chalk-line/15 pb-2">
            <span className="font-mono text-xs uppercase tracking-wider font-bold text-brass">
              ✦ {expertView ? 'ONE-BOX GENERATOR' : 'DESCRIBE YOUR STORY'}
            </span>
            {expertView && (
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
            )}
          </div>

          {oneBoxMode === 'prompt' || !expertView ? (
            <div className="space-y-3">
              <label className="block font-mono text-[10px] text-chalk-line/60 uppercase">
                {expertView ? 'Describe Distributed Architecture' : 'Describe Your Idea'}
              </label>
              <textarea
                data-testid="one-box-prompt-input"
                value={oneBoxPrompt}
                onChange={(e) => setOneBoxPrompt(e.target.value)}
                placeholder={
                  expertView
                    ? 'Describe architecture in one box (e.g. Real-time payment processing with Redis cache & Kafka queue)...'
                    : 'Tell us what happens (e.g. How a local clinic books visits, sends reminders, and checks patients in)...'
                }
                rows={5}
                className="w-full px-3 py-2 rounded bg-[#0A1624] border border-chalk-line/20 text-chalk-line placeholder:text-chalk-line/30 font-body text-xs focus:border-signal-cyan focus:outline-none resize-none"
              />
              <div className="space-y-1.5">
                <span className="font-mono text-[9px] text-chalk-line/40 uppercase block">
                  {expertView ? 'Preset Topologies:' : 'Example Stories:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(expertView
                    ? [
                        'Event-Driven Streaming',
                        'Zero-Trust Microservices',
                        'CQRS Event Sourcing',
                        'Serverless Edge',
                      ]
                    : ['Food delivery', 'Clinic booking', 'Online store', 'Event tickets']
                  ).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setOneBoxPrompt(chip)}
                      className="px-2 py-1 rounded bg-[#0D1E30] hover:bg-[#132A45] text-chalk-line/70 hover:text-signal-cyan font-mono text-[10px] border border-chalk-line/10 transition-colors"
                    >
                      +{chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block font-mono text-[10px] text-chalk-line/60 uppercase">
                OpenAPI Spec / Swagger URL / Docker Compose
              </label>
              <textarea
                data-testid="one-box-spec-input"
                value={oneBoxPrompt}
                onChange={(e) => setOneBoxPrompt(e.target.value)}
                placeholder="Paste OpenAPI/Swagger URL (https://...) or raw YAML / JSON / Mermaid / Docker Compose spec..."
                rows={6}
                className="w-full px-3 py-2 rounded bg-[#0A1624] border border-chalk-line/20 text-chalk-line placeholder:text-chalk-line/30 font-mono text-[11px] focus:border-signal-cyan focus:outline-none resize-none"
              />
            </div>
          )}

          <button
            type="button"
            data-testid="one-box-generate-btn"
            disabled={isOneBoxGenerating || !oneBoxPrompt.trim()}
            onClick={onOneBoxGenerate}
            className="w-full py-2.5 px-3 rounded font-mono text-xs uppercase tracking-widest font-bold bg-signal-cyan text-blueprint-ink hover:bg-signal-cyan/90 disabled:opacity-40 transition-all flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(76,184,196,0.25)]"
          >
            {isOneBoxGenerating ? '⚙ Synthesizing 3D Graph…' : '✦ Generate Scene'}
          </button>
        </div>
      )}

      {/* Tab 3: ASSETS VIEW */}
      {activeTab === 'assets' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="border-b border-chalk-line/15 pb-2">
            <span className="font-mono text-xs uppercase tracking-wider font-bold text-chalk-line">
              SCENE ASSETS &amp; NARRATION
            </span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <p className="text-chalk-line/60 text-[11px] leading-relaxed">
              Audio narrations and talking track attachments configured per stage. Select a stage to record or attach narration audio in the Inspector.
            </p>

            <div className="space-y-2">
              {stages.map((stg, i) => (
                <div
                  key={`asset-stage-${i}`}
                  onClick={() => onSelectStage(i)}
                  className="p-2.5 rounded border border-chalk-line/10 bg-[#0A1624] flex items-center justify-between cursor-pointer hover:border-chalk-line/30"
                >
                  <span className="font-semibold text-chalk-line/80 truncate">
                    0{i + 1} // {stg.title}
                  </span>
                  {stg.narration_asset_id ? (
                    <span className="text-olive-success font-bold text-[10px]">✓ Audio</span>
                  ) : (
                    <span className="text-chalk-line/40 text-[10px]">No Audio</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
export default LeftRail
