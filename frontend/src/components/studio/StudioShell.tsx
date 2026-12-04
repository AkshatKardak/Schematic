/**
 * StudioShell.tsx — Master CAD Studio Workspace Shell
 * ───────────────────────────────────────────────────
 * Coordinates the 3-pane professional CAD layout:
 * - Top Bar: branding, editable title, health badge, action triggers
 * - Left Rail: tabbed (STAGES / GENERATE / ASSETS), collapsible
 * - Center Viewport: R3F Canvas with auto-fit, LOD labels, controls & minimap
 * - Right Inspector: selection-driven stage editing or scene health findings
 * - Bottom Timeline: stage scrubber, play/pause sequence player
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import type { UseFormRegister, UseFormSetValue, UseFormWatch } from 'react-hook-form'
import type { StudioStage } from './studioTypes'
import type { TemplateType, HealthScore, GraphNode } from '../../lib/types'
import type { InferredConnection } from '../../lib/builderAutomation'
import type { ChaosState } from '../ChaosControlDeck'
import StudioTopBar from './StudioTopBar'
import LeftRail from './LeftRail'
import CanvasViewport from './CanvasViewport'
import Inspector from './Inspector'
import StageTimeline from './StageTimeline'

interface StudioShellProps {
  fields: { id: string }[]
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
  onNavigateDashboard?: () => void
  // Stages & Selection
  stages: StudioStage[]
  nodes?: GraphNode[]
  activeIdx: number
  onSelectStage: (idx: number) => void
  onAddStage: () => void
  onDuplicateStage: (idx: number) => void
  onDeleteStage: (idx: number) => void
  onAutoDescribe: () => void
  // One-Box Generator
  oneBoxPrompt: string
  setOneBoxPrompt: (p: string) => void
  oneBoxMode: 'prompt' | 'url_spec'
  setOneBoxMode: (m: 'prompt' | 'url_spec') => void
  isOneBoxGenerating: boolean
  onOneBoxGenerate: () => void
  // Conduits / Connections
  connections?: InferredConnection[]
  onAddConnection?: (from: string | number, to: string | number, protocol: string) => void
  onRemoveConnection?: (index: number) => void
  // Chaos State & Highlighting
  chaosState: ChaosState
  highlightedNodeIds?: string[]
  // Audio upload
  uploadingAudioIdx?: number | null
  onAudioUpload?: (idx: number, file?: File) => void
  // Modal triggers
  onOpenCopilot?: () => void
  onOpenGeneratorModal?: () => void
  onOpenDocsModal?: () => void
  onOpenExportModal?: () => void
  onOpenHistoryDrawer?: () => void
  onOpenPublishModal?: () => void
  // Form hooks
  register: UseFormRegister<any>
  setValue: UseFormSetValue<any>
  watch: UseFormWatch<any>
  className?: string
}

export const StudioShell: React.FC<StudioShellProps> = ({
  fields,
  sceneTitle,
  onTitleChange,
  selectedTemplate,
  onSelectTemplate,
  templates,
  healthData,
  isHealthLoading = false,
  collaboratorCount = 1,
  isSaving = false,
  sceneStatus,
  shareSlug,
  onNavigateDashboard = () => {},
  stages,
  nodes = [],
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
  connections = [],
  onAddConnection = () => {},
  onRemoveConnection = () => {},
  chaosState,
  highlightedNodeIds = [],
  uploadingAudioIdx = null,
  onAudioUpload = () => {},
  onOpenCopilot = () => {},
  onOpenGeneratorModal = () => {},
  onOpenDocsModal = () => {},
  onOpenExportModal = () => {},
  onOpenHistoryDrawer = () => {},
  onOpenPublishModal = () => {},
  register,
  setValue,
  watch,
  className = '',
}) => {
  // Persistent Left Rail Collapse State
  const [isLeftRailCollapsed, setIsLeftRailCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('schematic_studio_rail_collapsed') === 'true'
    } catch {
      return false
    }
  })

  const handleToggleLeftRail = useCallback(() => {
    setIsLeftRailCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('schematic_studio_rail_collapsed', String(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }, [])

  // Mobile Inspector Drawer Open State (< 1280px)
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState(false)

  // Keyboard navigation for studio (Arrow keys to change stage, Escape to deselect)
  useEffect(() => {
    const handleStudioKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement
      const isInput =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl?.getAttribute('contenteditable') === 'true'

      if (isInput) return

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault()
        if (stages.length > 0) {
          onSelectStage((activeIdx + 1) % stages.length)
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        if (stages.length > 0) {
          onSelectStage(activeIdx > 0 ? activeIdx - 1 : stages.length - 1)
        }
      }
    }

    window.addEventListener('keydown', handleStudioKeyDown)
    return () => window.removeEventListener('keydown', handleStudioKeyDown)
  }, [stages.length, activeIdx, onSelectStage])

  // Map node-ID connections to stage indices for 3D CanvasViewport stage conduits without altering node-keyed Inspector state
  const canvasConnections = useMemo(() => {
    if (!connections || connections.length === 0) return connections
    return connections.map((c) => {
      if (typeof c.from === 'number' && typeof c.to === 'number') return c
      const resolveStageEndpoint = (endpoint: string | number) => {
        if (typeof endpoint === 'number') return endpoint
        const directIdx = stages.findIndex((s) => s.id === endpoint || s.title === endpoint)
        if (directIdx >= 0) return directIdx
        const focusIdx = stages.findIndex(
          (s) => s.node_id === endpoint || s.focus_node_ids?.includes(endpoint)
        )
        return focusIdx >= 0 ? focusIdx : endpoint
      }
      return {
        ...c,
        from: resolveStageEndpoint(c.from),
        to: resolveStageEndpoint(c.to),
      }
    })
  }, [connections, stages])

  return (
    <div
      className={`min-h-screen bg-[#050C16] text-chalk-line flex flex-col relative select-none overflow-hidden ${className}`}
      data-testid="studio-shell"
    >
      {/* 1. Studio Top Navigation Bar */}
      <StudioTopBar
        sceneTitle={sceneTitle}
        onTitleChange={onTitleChange}
        selectedTemplate={selectedTemplate}
        onSelectTemplate={onSelectTemplate}
        templates={templates}
        healthData={healthData}
        isHealthLoading={isHealthLoading}
        collaboratorCount={collaboratorCount}
        isSaving={isSaving}
        sceneStatus={sceneStatus}
        shareSlug={shareSlug}
        onNavigateDashboard={onNavigateDashboard}
        onOpenCopilot={onOpenCopilot}
        onOpenGeneratorModal={onOpenGeneratorModal}
        onOpenDocsModal={onOpenDocsModal}
        onOpenExportModal={onOpenExportModal}
        onOpenHistoryDrawer={onOpenHistoryDrawer}
        onOpenPublishModal={onOpenPublishModal}
        onToggleMobileInspector={() => setIsMobileInspectorOpen((p) => !p)}
      />

      {/* 2. Middle 3-Pane CAD Area */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Rail (Tabbed, Collapsible) */}
        <LeftRail
          fields={fields}
          stages={stages}
          activeIdx={activeIdx}
          onSelectStage={onSelectStage}
          onAddStage={onAddStage}
          onDuplicateStage={onDuplicateStage}
          onDeleteStage={onDeleteStage}
          onAutoDescribe={onAutoDescribe}
          oneBoxPrompt={oneBoxPrompt}
          setOneBoxPrompt={setOneBoxPrompt}
          oneBoxMode={oneBoxMode}
          setOneBoxMode={setOneBoxMode}
          isOneBoxGenerating={isOneBoxGenerating}
          onOneBoxGenerate={onOneBoxGenerate}
          register={register}
          watch={watch}
          isCollapsed={isLeftRailCollapsed}
          onToggleCollapse={handleToggleLeftRail}
        />

        {/* Center 3D Viewport with Auto-Fit */}
        <main className="flex-1 flex flex-col relative overflow-hidden bg-[#050C16]">
          <CanvasViewport
            stages={stages}
            nodes={nodes}
            activeIdx={activeIdx}
            onSelectStage={(idx) => {
              onSelectStage(idx)
              setIsMobileInspectorOpen(true)
            }}
            selectedTemplate={selectedTemplate}
            chaosState={chaosState}
            highlightedNodeIds={highlightedNodeIds}
            connections={canvasConnections}
            onOpenGenerate={() => {
              if (isLeftRailCollapsed) setIsLeftRailCollapsed(false)
            }}
            onAddStage={onAddStage}
          />
        </main>

        {/* Right Inspector (Selection-Driven) */}
        <Inspector
          selectedStageIdx={activeIdx}
          stages={stages}
          nodes={nodes}
          onDeselect={() => onSelectStage(-1)}
          onSelectStage={onSelectStage}
          connections={connections}
          onAddConnection={onAddConnection}
          onRemoveConnection={onRemoveConnection}
          healthData={healthData}
          selectedTemplate={selectedTemplate}
          onAutoDescribe={onAutoDescribe}
          uploadingAudioIdx={uploadingAudioIdx}
          onAudioUpload={onAudioUpload}
          register={register}
          setValue={setValue}
          watch={watch}
          isOpenMobile={isMobileInspectorOpen}
          onCloseMobile={() => setIsMobileInspectorOpen(false)}
        />
      </div>

      {/* 3. Bottom Timeline Scrubber */}
      <StageTimeline
        stages={stages}
        activeIdx={activeIdx}
        onSelectStage={onSelectStage}
        onAutoDescribe={onAutoDescribe}
        selectedTemplate={selectedTemplate}
      />
    </div>
  )
}
export default StudioShell
