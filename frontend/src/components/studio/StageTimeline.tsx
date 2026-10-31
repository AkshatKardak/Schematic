/**
 * StageTimeline.tsx — Studio Stage Timeline Scrubber
 * ──────────────────────────────────────────────────
 * Interactive timeline bar at bottom of CAD Studio:
 * - Play/Pause automatic sequence walkthrough
 * - Prev/Next step buttons
 * - Individual stage segments with click-to-focus and progress indicators
 * - Actionable "X of N stages have descriptions" warning linking to Auto-describe
 * - Topology name badge & 3D navigation keyboard hints
 */

import React, { useState, useEffect } from 'react'
import type { StudioStage } from './studioTypes'
import type { TemplateType } from '../../lib/types'
import useReducedMotion from '../../hooks/useReducedMotion'

interface StageTimelineProps {
  stages: StudioStage[]
  activeIdx: number
  onSelectStage: (idx: number) => void
  onAutoDescribe: () => void
  selectedTemplate: TemplateType
  className?: string
}

export const StageTimeline: React.FC<StageTimelineProps> = ({
  stages,
  activeIdx,
  onSelectStage,
  onAutoDescribe,
  selectedTemplate,
  className = '',
}) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const reducedMotion = useReducedMotion()

  const stageCount = stages.length

  // Auto-play stepper when isPlaying is true
  useEffect(() => {
    if (!isPlaying || stageCount <= 1 || reducedMotion) return
    const timer = setInterval(() => {
      onSelectStage((activeIdx + 1) % stageCount)
    }, 3200)
    return () => clearInterval(timer)
  }, [isPlaying, activeIdx, stageCount, reducedMotion, onSelectStage])

  // Count stages with missing descriptions
  const missingDescCount = stages.filter((s) => !s.description || s.description.trim().length === 0).length

  const handlePrev = () => {
    if (stageCount === 0) return
    onSelectStage(activeIdx > 0 ? activeIdx - 1 : stageCount - 1)
  }

  const handleNext = () => {
    if (stageCount === 0) return
    onSelectStage((activeIdx + 1) % stageCount)
  }

  return (
    <footer
      className={`border-t border-chalk-line/15 bg-[#081524]/95 px-4 sm:px-6 py-2.5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs font-mono select-none z-20 ${className}`}
      data-testid="studio-timeline"
      aria-label="Stage Timeline Scrubber"
    >
      {/* Left: Playback Controls & Segments */}
      <div className="flex items-center gap-3 w-full md:w-auto">
        {/* Play / Pause Button */}
        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          disabled={stageCount <= 1}
          className={`px-2 py-1 rounded border text-[11px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
            isPlaying
              ? 'border-signal-cyan bg-signal-cyan/20 text-signal-cyan shadow-[0_0_10px_rgba(76,184,196,0.3)]'
              : 'border-chalk-line/20 bg-[#0A1828] text-chalk-line/80 hover:border-chalk-line/40'
          }`}
          aria-label={isPlaying ? 'Pause timeline playback' : 'Play timeline sequence'}
        >
          <span>{isPlaying ? '⏸' : '▶'}</span>
          <span className="hidden sm:inline">{isPlaying ? 'PAUSE' : 'PLAY'}</span>
        </button>

        {/* Prev & Next Step Buttons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrev}
            disabled={stageCount <= 1}
            className="p-1 rounded border border-chalk-line/15 hover:border-chalk-line/35 text-chalk-line/70 hover:text-white disabled:opacity-30"
            aria-label="Previous stage"
            title="Previous stage"
          >
            ⏮
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={stageCount <= 1}
            className="p-1 rounded border border-chalk-line/15 hover:border-chalk-line/35 text-chalk-line/70 hover:text-white disabled:opacity-30"
            aria-label="Next stage"
            title="Next stage"
          >
            ⏭
          </button>
        </div>

        {/* Segmented Timeline Ribbon */}
        <div className="flex items-center gap-1.5 flex-1 md:flex-initial min-w-[160px] max-w-sm">
          {stages.map((stg, i) => {
            const isSelected = i === activeIdx
            return (
              <button
                key={`segment-${i}`}
                type="button"
                onClick={() => onSelectStage(i)}
                className={`flex-1 h-6 px-1.5 rounded-sm border transition-all flex items-center justify-between text-[10px] ${
                  isSelected
                    ? 'border-signal-cyan bg-signal-cyan/20 text-signal-cyan font-bold shadow-[0_0_10px_rgba(76,184,196,0.2)]'
                    : 'border-chalk-line/10 bg-[#0A1828] text-chalk-line/60 hover:border-chalk-line/30 hover:text-chalk-line'
                }`}
                title={`Stage 0${i + 1}: ${stg.title}`}
                aria-label={`Jump to stage 0${i + 1}: ${stg.title}`}
              >
                <span>0{i + 1}</span>
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: stg.color || '#4CB8C4' }}
                />
              </button>
            )
          })}
        </div>

        {/* Active Stage Indicator */}
        <span className="font-bold text-chalk-line hidden sm:inline-block truncate max-w-[150px]">
          {stages[activeIdx]?.title || `Stage ${activeIdx + 1}`}
        </span>
      </div>

      {/* Center: Incomplete Description Warning Hint */}
      {missingDescCount > 0 && (
        <div className="flex items-center gap-1.5 text-amber-300/90 text-[11px] bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/25">
          <span>⚠️</span>
          <span>{missingDescCount} of {stageCount} stages lack descriptions ·</span>
          <button
            type="button"
            onClick={onAutoDescribe}
            className="text-signal-cyan underline hover:text-cyan-300 font-bold"
          >
            Auto-describe
          </button>
        </div>
      )}

      {/* Right: Topology & Navigation Help */}
      <div className="hidden lg:flex items-center gap-4 text-chalk-line/50 text-[11px]">
        <span className="text-brass font-bold uppercase tracking-wider">
          Topology: {selectedTemplate.replace(/_/g, ' ')}
        </span>
        <span>·</span>
        <span className="text-chalk-line/40">
          Rotate: L-Drag · Pan: R-Drag · Zoom: Scroll · Fit: F
        </span>
      </div>
    </footer>
  )
}
export default StageTimeline
