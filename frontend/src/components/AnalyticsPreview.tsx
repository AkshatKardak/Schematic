import React from 'react'

interface AnalyticsPreviewProps {
  className?: string
  totalViews?: number
  completionRate?: number
}

export const AnalyticsPreview: React.FC<AnalyticsPreviewProps> = ({
  className = '',
  totalViews = 1420,
  completionRate = 84.5,
}) => {
  return (
    <div
      className={`rounded-lg border border-chalk-line/15 bg-blueprint-ink/90 p-4 shadow-xl select-none ${className}`}
      data-testid="analytics-preview"
    >
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-signal-cyan font-bold flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-signal-cyan" />
          Analytics Drop-off Telemetry
        </span>
        <span className="font-mono text-[10px] text-olive-success font-semibold">
          Active Stream
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="p-2.5 rounded border border-chalk-line/10 bg-[#06101B]">
          <div className="font-mono text-[9px] uppercase text-chalk-line/50">Total Views</div>
          <div className="font-display text-base font-bold text-chalk-line">{totalViews.toLocaleString()}</div>
        </div>
        <div className="p-2.5 rounded border border-chalk-line/10 bg-[#06101B]">
          <div className="font-mono text-[9px] uppercase text-chalk-line/50">Completion Rate</div>
          <div className="font-display text-base font-bold text-signal-cyan">{completionRate}%</div>
        </div>
      </div>

      <div className="h-1.5 w-full bg-chalk-line/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-signal-cyan to-brass rounded-full"
          style={{ width: `${completionRate}%` }}
        />
      </div>
    </div>
  )
}

export default AnalyticsPreview
