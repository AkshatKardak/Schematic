import { useState } from 'react'
import type { HealthScore } from '../lib/types'

interface Props {
  health: HealthScore | undefined
  isLoading?: boolean
}

export default function HealthScoreBadge({ health, isLoading }: Props) {
  const [open, setOpen] = useState(false)

  if (isLoading || !health) {
    return (
      <div className="font-mono text-xs text-graphite-muted px-2.5 py-1 bg-chalk-bg rounded border border-steel-border">
        Score: --
      </div>
    )
  }

  const score = health.score
  let scoreColor = 'text-olive-success border-olive-success/30 bg-olive-success/10'
  if (score < 60) {
    scoreColor = 'text-oxide-red border-oxide-red/30 bg-oxide-red/10'
  } else if (score < 80) {
    scoreColor = 'text-brass border-brass/30 bg-brass/10'
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`font-mono text-xs uppercase tracking-widest px-3 py-1 rounded border flex items-center gap-1.5 transition-colors ${scoreColor}`}
      >
        <span className="font-bold">{score}/100</span>
        <span>Health</span>
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-80 bg-white border border-steel-border shadow-xl rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-steel-border pb-2">
            <h4 className="font-display text-sm font-semibold text-graphite-text">Explainer Health Score</h4>
            <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${scoreColor}`}>{score}/100</span>
          </div>

          <p className="font-body text-xs text-graphite-muted">
            Computed based on stage count, descriptions, icons, and readability pacing.
          </p>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {!health.findings || health.findings.length === 0 ? (
              <div className="p-2 bg-olive-success/10 text-olive-success rounded font-body text-xs flex items-center gap-2">
                ✓ All quality checks passed cleanly!
              </div>
            ) : (
              health.findings.map((f: any, i: number) => (
                <div
                  key={i}
                  className={`p-2 rounded font-body text-xs ${
                    f.type === 'error'
                      ? 'bg-oxide-red/10 text-oxide-red border border-oxide-red/20'
                      : f.type === 'warning'
                      ? 'bg-brass/10 text-brass border border-brass/20'
                      : 'bg-blueprint-paper text-graphite-text border border-steel-border'
                  }`}
                >
                  <span className="font-mono uppercase text-[10px] block font-bold mb-0.5 opacity-80">
                    [{f.category}]
                  </span>
                  {f.message}
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-steel-border flex justify-end">
            <button
              onClick={() => setOpen(false)}
              className="font-mono text-xs text-graphite-muted hover:text-graphite-text"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
