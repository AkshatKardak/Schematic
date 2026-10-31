/**
 * ViewControls.tsx — CAD Viewport Control Cluster & Shortcuts
 * ───────────────────────────────────────────────────────────
 * Vertical control cluster for zoom, auto-fit, reset, and grid toggle.
 * Listens for keyboard shortcuts: F (fit), +/- (zoom), 0 (reset).
 */

import React, { useEffect } from 'react'

interface ViewControlsProps {
  onZoomIn: () => void
  onZoomOut: () => void
  onFitToView: () => void
  onResetView: () => void
  showGrid: boolean
  onToggleGrid: () => void
  className?: string
}

export const ViewControls: React.FC<ViewControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onFitToView,
  onResetView,
  showGrid,
  onToggleGrid,
  className = '',
}) => {
  // Global keyboard shortcuts (F, +, -, 0) when not inside an input/textarea
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement
      const isInput =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl?.getAttribute('contenteditable') === 'true'

      if (isInput) return

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        onFitToView()
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        onZoomIn()
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault()
        onZoomOut()
      } else if (e.key === '0') {
        e.preventDefault()
        onResetView()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onFitToView, onZoomIn, onZoomOut, onResetView])

  return (
    <div
      className={`flex flex-col rounded-sm border border-chalk-line/20 bg-[#081524]/95 shadow-xl p-1 gap-1 select-none backdrop-blur-none z-20 ${className}`}
      role="toolbar"
      aria-label="3D Viewport Controls"
    >
      <button
        type="button"
        onClick={onFitToView}
        data-testid="view-control-fit"
        className="p-1.5 rounded-sm text-chalk-line/80 hover:text-signal-cyan hover:bg-signal-cyan/15 transition-colors text-xs font-mono flex items-center justify-center"
        aria-label="Fit graph to view (F)"
        title="Fit graph to view (F)"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2 5V2h3M14 5V2h-3M2 11v3h3M14 11v3h-3" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onZoomIn}
        data-testid="view-control-zoom-in"
        className="p-1.5 rounded-sm text-chalk-line/80 hover:text-signal-cyan hover:bg-signal-cyan/15 transition-colors text-xs font-mono flex items-center justify-center"
        aria-label="Zoom in (+)"
        title="Zoom in (+)"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7" cy="7" r="5" />
          <path d="M7 4.5v5M4.5 7h5M11 11l3.5 3.5" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onZoomOut}
        data-testid="view-control-zoom-out"
        className="p-1.5 rounded-sm text-chalk-line/80 hover:text-signal-cyan hover:bg-signal-cyan/15 transition-colors text-xs font-mono flex items-center justify-center"
        aria-label="Zoom out (-)"
        title="Zoom out (-)"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="7" cy="7" r="5" />
          <path d="M4.5 7h5M11 11l3.5 3.5" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onResetView}
        data-testid="view-control-reset"
        className="p-1.5 rounded-sm text-chalk-line/80 hover:text-brass hover:bg-brass/15 transition-colors text-xs font-mono flex items-center justify-center"
        aria-label="Reset camera orientation (0)"
        title="Reset camera orientation (0)"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9L2 6" />
          <path d="M2 2v4h4" />
        </svg>
      </button>

      <div className="h-px bg-chalk-line/15 my-0.5" />

      <button
        type="button"
        onClick={onToggleGrid}
        data-testid="view-control-grid"
        className={`p-1.5 rounded-sm transition-colors text-xs font-mono flex items-center justify-center ${
          showGrid
            ? 'text-signal-cyan bg-signal-cyan/15'
            : 'text-chalk-line/40 hover:text-chalk-line hover:bg-chalk-line/10'
        }`}
        aria-label="Toggle grid floor"
        title="Toggle grid floor"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="2" width="12" height="12" rx="1" />
          <path d="M6 2v12M10 2v12M2 6h12M2 10h12" />
        </svg>
      </button>
    </div>
  )
}
export default ViewControls
