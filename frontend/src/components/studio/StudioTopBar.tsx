/**
 * StudioTopBar.tsx — Engineering CAD Studio Top Navigation Bar
 * ────────────────────────────────────────────────────────────
 * Features:
 * - Brand logo & Live collaborator count
 * - Inline-editable scene name
 * - Unobtrusive "Saved / Saving…" status indicator
 * - Template selector dropdown (8 topologies)
 * - Health score badge with finding tooltip
 * - Action buttons: Copilot, Generator, Draft Docs, Export, History, Publish
 * - Responsive overflow menu on < 1280px viewports
 */

import React, { useState } from 'react'
import type { TemplateType, HealthScore } from '../../lib/types'
import { useUIStore } from '../../stores/uiStore'
import HealthScoreBadge from '../HealthScoreBadge'
import SoundToggle from '../SoundToggle'
import StatusBadge from '../StatusBadge'

export const DEFAULT_TEMPLATES: TemplateType[] = [
  'linear_pipeline',
  'hub_spoke',
  'warehouse_grid',
  'branching',
  'event_driven_mesh',
  'cqrs_event_sourcing',
  'microservices_dag',
  'serverless_edge',
]

interface StudioTopBarProps {
  sceneTitle: string
  onTitleChange?: (newTitle: string) => void
  selectedTemplate: TemplateType
  onSelectTemplate: (template: TemplateType) => void
  templates?: TemplateType[]
  healthData?: HealthScore
  isHealthLoading?: boolean
  collaboratorCount?: number
  isSaving?: boolean
  sceneStatus?: string
  shareSlug?: string
  onNavigateDashboard: () => void
  // Modal / Drawer open handlers
  onOpenCopilot: () => void
  onOpenGeneratorModal: () => void
  onOpenDocsModal: () => void
  onOpenExportModal: () => void
  onOpenHistoryDrawer: () => void
  onOpenPublishModal: () => void
  onToggleMobileInspector?: () => void
  className?: string
}

export const StudioTopBar: React.FC<StudioTopBarProps> = ({
  sceneTitle,
  onTitleChange,
  selectedTemplate,
  onSelectTemplate,
  templates = DEFAULT_TEMPLATES,
  healthData,
  isHealthLoading = false,
  collaboratorCount = 1,
  isSaving = false,
  sceneStatus,
  shareSlug,
  onNavigateDashboard,
  onOpenCopilot,
  onOpenGeneratorModal,
  onOpenDocsModal,
  onOpenExportModal,
  onOpenHistoryDrawer,
  onOpenPublishModal,
  onToggleMobileInspector,
  className = '',
}) => {
  const expertView = useUIStore((s) => s.expertView)
  const toggleExpertView = useUIStore((s) => s.toggleExpertView)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [localTitle, setLocalTitle] = useState(sceneTitle)
  const [showOverflow, setShowOverflow] = useState(false)

  const handleTitleSubmit = () => {
    setIsEditingTitle(false)
    if (localTitle.trim() && localTitle !== sceneTitle && onTitleChange) {
      onTitleChange(localTitle.trim())
    }
  }

  return (
    <header
      className={`sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 py-2.5 border-b border-chalk-line/15 bg-[#081524]/95 text-chalk-line select-none ${className}`}
      data-testid="studio-topbar"
    >
      {/* Left: Brand Logo, Scene Name & Collaborators */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={onNavigateDashboard}
          className="flex items-center gap-2 group focus:outline-none shrink-0"
          aria-label="Back to dashboard"
        >
          <span className="font-heading text-base sm:text-lg font-black tracking-widest text-brass group-hover:text-polished-brass transition-colors">
            SCHEMATIC
          </span>
          <span className="font-mono text-[9px] text-signal-cyan/80 bg-signal-cyan/10 border border-signal-cyan/25 px-1.5 py-0.5 rounded uppercase tracking-widest font-semibold">
            {expertView ? 'STUDIO' : 'EDITOR'}
          </span>
        </button>

        <span className="hidden sm:inline-block h-4 w-px bg-chalk-line/15" />

        {/* Inline-Editable Scene Name */}
        <div className="min-w-0 max-w-[200px] md:max-w-xs">
          {isEditingTitle ? (
            <input
              type="text"
              value={localTitle}
              autoFocus
              onChange={(e) => setLocalTitle(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleTitleSubmit()}
              className="px-2 py-0.5 rounded bg-[#0A1828] border border-signal-cyan text-chalk-line font-display text-xs font-semibold focus:outline-none w-full"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingTitle(true)}
              className="text-left font-display text-xs font-semibold text-chalk-line/90 hover:text-white truncate block w-full hover:underline decoration-dotted"
              title="Click to rename scene"
            >
              {sceneTitle || 'Untitled Architecture'}
            </button>
          )}
        </div>

        {/* Save State Indicator */}
        <span className="hidden md:inline-flex items-center gap-1 font-mono text-[10px] text-chalk-line/40">
          {isSaving ? (
            <span className="text-amber-400">Saving…</span>
          ) : (
            <span className="text-olive-success/80">Saved ✓</span>
          )}
        </span>

        {/* Collaborators Live Pill */}
        {collaboratorCount > 1 && (
          <span className="hidden lg:flex items-center gap-1.5 rounded bg-signal-cyan/10 border border-signal-cyan/30 px-2 py-0.5 font-mono text-[9px] text-signal-cyan uppercase tracking-widest font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
            {collaboratorCount} Live
          </span>
        )}
      </div>

      {/* Right: Expert Toggle, Actions, Health & Publish */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Single Expert View Toggle (off by default) */}
        <button
          type="button"
          role="switch"
          aria-checked={expertView}
          data-testid="expert-view-toggle"
          onClick={toggleExpertView}
          className={`hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider px-2 py-1 rounded border transition-colors ${
            expertView
              ? 'border-brass bg-brass/20 text-brass font-bold'
              : 'border-chalk-line/20 bg-[#0E2238] text-chalk-line/65 hover:text-white'
          }`}
          title="Show technical layout and protocol controls"
        >
          <span>{expertView ? '✓' : '○'}</span>
          <span>Expert view</span>
        </button>

        {/* Template Selector Dropdown (Expert View only) */}
        {expertView && (
          <select
            value={selectedTemplate}
            onChange={(e) => onSelectTemplate(e.target.value as TemplateType)}
            className="font-mono text-[11px] uppercase tracking-wider bg-[#0E2238] border border-chalk-line/20 rounded px-2 py-1 text-chalk-line focus:border-signal-cyan focus:outline-none hidden sm:inline-block"
            aria-label="Select topology pattern"
          >
            {templates.map((t) => (
              <option key={t} value={t}>
                {t.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        )}

        {/* Health Score Badge with finding summary */}
        <div title={healthData?.score !== undefined ? `Health Score: ${healthData.score}/100` : 'Story completeness score'}>
          <HealthScoreBadge health={healthData} isLoading={isHealthLoading} />
        </div>

        {/* Global Sound Toggle */}
        <SoundToggle showLabel={false} />

        {/* AI Copilot & Radar Button */}
        <button
          type="button"
          onClick={onOpenCopilot}
          className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 bg-signal-cyan/15 border border-signal-cyan/40 text-signal-cyan rounded hover:bg-signal-cyan hover:text-blueprint-ink transition-all font-bold shadow-sm hidden md:flex items-center gap-1.5"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-signal-cyan animate-pulse" />
          ✦ {expertView ? 'Copilot' : 'Ask Helper'}
        </button>

        {/* AI Generator Button */}
        <button
          type="button"
          onClick={onOpenGeneratorModal}
          className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 bg-brass/15 border border-brass/40 text-brass rounded hover:bg-brass hover:text-blueprint-ink transition-all font-bold shadow-sm hidden md:inline-block"
        >
          ✦ {expertView ? 'AI Gen' : 'New Idea'}
        </button>

        {/* Primary Desktop Action Buttons */}
        <div className="hidden xl:flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDocsModal}
            className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 bg-[#0E2238] border border-chalk-line/20 text-chalk-line/80 rounded hover:border-chalk-line/40 hover:text-white transition-colors"
          >
            {expertView ? 'Draft Docs' : 'Summary'}
          </button>
          <button
            type="button"
            onClick={onOpenExportModal}
            className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 bg-[#0E2238] border border-chalk-line/20 text-chalk-line/80 rounded hover:border-chalk-line/40 hover:text-white transition-colors"
          >
            Export ⤓
          </button>
          <button
            type="button"
            onClick={onOpenHistoryDrawer}
            className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 bg-[#0E2238] border border-chalk-line/20 text-chalk-line/80 rounded hover:border-chalk-line/40 hover:text-white transition-colors"
          >
            History
          </button>
        </div>

        {/* Status Badge */}
        {sceneStatus && (
          <span className="hidden sm:inline-flex">
            <StatusBadge status={sceneStatus as any} />
          </span>
        )}

        {/* Publish / Live Link */}
        {sceneStatus !== 'published' ? (
          <button
            type="button"
            onClick={onOpenPublishModal}
            className="font-mono text-[11px] uppercase tracking-widest px-3.5 py-1 bg-signal-cyan hover:bg-signal-cyan/90 text-blueprint-ink rounded font-bold transition-all shadow-[0_0_12px_rgba(76,184,196,0.25)]"
          >
            Publish
          </button>
        ) : shareSlug ? (
          <a
            href={`/p/${shareSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[11px] uppercase tracking-widest px-3 py-1 border border-olive-success text-olive-success rounded hover:bg-olive-success/15 transition-colors font-bold"
          >
            View Live →
          </a>
        ) : null}

        {/* Mobile Inspector Drawer Toggle (< 1280px) */}
        {onToggleMobileInspector && (
          <button
            type="button"
            onClick={onToggleMobileInspector}
            className="lg:hidden p-1.5 rounded border border-chalk-line/20 text-chalk-line/70 hover:text-signal-cyan"
            aria-label="Toggle Inspector"
            title="Toggle Inspector"
          >
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="2" width="12" height="12" rx="1" />
              <path d="M10 2v12" />
            </svg>
          </button>
        )}

        {/* Overflow Menu on Narrower Viewports (< 1280px) */}
        <div className="relative xl:hidden">
          <button
            type="button"
            onClick={() => setShowOverflow((p) => !p)}
            className="p-1.5 rounded border border-chalk-line/20 text-chalk-line/70 hover:text-white"
            aria-label="More actions"
            title="More actions"
          >
            •••
          </button>

          {showOverflow && (
            <div
              className="absolute right-0 top-full mt-1.5 w-48 rounded bg-[#081524] border border-chalk-line/25 shadow-2xl py-1 z-50 text-xs font-mono"
              onMouseLeave={() => setShowOverflow(false)}
            >
              <button
                type="button"
                onClick={() => { setShowOverflow(false); onOpenDocsModal() }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#0E2238] text-chalk-line/80 hover:text-white"
              >
                Draft Docs
              </button>
              <button
                type="button"
                onClick={() => { setShowOverflow(false); onOpenExportModal() }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#0E2238] text-chalk-line/80 hover:text-white"
              >
                Export ⤓
              </button>
              <button
                type="button"
                onClick={() => { setShowOverflow(false); onOpenHistoryDrawer() }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#0E2238] text-chalk-line/80 hover:text-white"
              >
                Version History
              </button>
              <button
                type="button"
                onClick={() => { setShowOverflow(false); onOpenGeneratorModal() }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#0E2238] text-brass hover:text-polished-brass font-bold md:hidden"
              >
                ✦ AI Generator
              </button>
              <button
                type="button"
                onClick={() => { setShowOverflow(false); onOpenCopilot() }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#0E2238] text-signal-cyan font-bold md:hidden"
              >
                ✦ AI Copilot & Radar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
export default StudioTopBar
