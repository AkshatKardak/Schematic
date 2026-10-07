import React from 'react'

interface PresentationModePreviewProps {
  className?: string
  currentSlide?: number
  totalSlides?: number
}

export const PresentationModePreview: React.FC<PresentationModePreviewProps> = ({
  className = '',
  currentSlide = 1,
  totalSlides = 5,
}) => {
  return (
    <div
      className={`rounded-lg border border-chalk-line/15 bg-blueprint-ink/90 p-4 shadow-xl select-none ${className}`}
      data-testid="presentation-mode-preview"
    >
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brass" />
          Presentation Deck Preview
        </span>
        <span className="font-mono text-[10px] text-chalk-line/60">
          Slide {currentSlide} / {totalSlides}
        </span>
      </div>

      <div className="rounded border border-chalk-line/10 bg-[#040A12] h-28 flex flex-col items-center justify-center text-center p-3">
        <h4 className="font-display text-xs font-semibold text-chalk-line mb-1">
          Full-Screen Narrative Explainer
        </h4>
        <p className="font-body text-[11px] text-chalk-line/50 max-w-xs">
          Step-by-step camera walkthrough driven by presenter notes and interactive stage waypoints.
        </p>
      </div>
    </div>
  )
}

export default PresentationModePreview
