import { useState } from 'react'
import type { HealthScore } from '../lib/types'
import type { HealthReport, HealthFinding } from '../lib/systemModel'

interface Props {
  health: HealthScore | HealthReport | undefined
  isLoading?: boolean
  onResolveFinding?: (id: string) => void
  onDismissFinding?: (id: string) => void
}

export default function HealthScoreBadge({
  health,
  isLoading,
  onResolveFinding,
  onDismissFinding,
}: Props) {
  const [open, setOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="font-mono text-xs text-graphite-muted px-2.5 py-1 bg-chalk-bg rounded border border-steel-border">
        Scoring...
      </div>
    )
  }

  if (!health || typeof health.score !== 'number') {
    return null
  }

  const score = health.score
  let scoreColor = 'text-olive-success border-olive-success/30 bg-olive-success/10'
  if (score < 60) {
    scoreColor = 'text-oxide-red border-oxide-red/30 bg-oxide-red/10'
  } else if (score < 80) {
    scoreColor = 'text-brass border-brass/30 bg-brass/10'
  }

  const findings = health.findings || []

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`font-mono text-xs uppercase tracking-widest px-3 py-1 rounded border flex items-center gap-1.5 transition-colors ${scoreColor}`}
        aria-expanded={open}
        aria-label={`Architecture Health Score: ${score} out of 100`}
      >
        <span className="font-bold">{score}/100</span>
        <span>Health</span>
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-96 bg-white border border-steel-border shadow-2xl rounded-lg p-4 space-y-3 font-sans text-graphite-text">
          <div className="flex items-center justify-between border-b border-steel-border pb-2.5">
            <div>
              <h4 className="font-display text-sm font-semibold text-graphite-text">
                Architecture & Risk Radar
              </h4>
              <p className="font-mono text-[10px] text-graphite-muted uppercase tracking-wider">
                Deterministic Rule Evaluation
              </p>
            </div>
            <span className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded ${scoreColor}`}>
              {score}/100
            </span>
          </div>

          <p className="font-body text-xs text-graphite-muted leading-relaxed">
            Evaluates circular dependencies, single points of failure (SPOF), synchronous critical paths, unowned services, and requirement coverage.
          </p>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {findings.length === 0 ? (
              <div className="p-3 bg-olive-success/10 text-olive-success rounded font-body text-xs flex items-center gap-2 border border-olive-success/20">
                <span>✓</span>
                <span>All architectural health checks passed cleanly! Zero critical risks found.</span>
              </div>
            ) : (
              findings.map((f: any, i: number) => {
                const severity = f.severity || (f.type === 'error' ? 'critical' : 'medium')
                const isCritical = severity === 'critical' || severity === 'high'
                const isResolved = f.status === 'resolved'
                const isDismissed = f.status === 'dismissed'

                return (
                  <div
                    key={f.id || i}
                    className={`p-3 rounded text-xs border space-y-1.5 transition-opacity ${
                      isResolved
                        ? 'bg-olive-success/5 border-olive-success/20 opacity-60'
                        : isDismissed
                        ? 'bg-slate-100 border-slate-200 opacity-50'
                        : isCritical
                        ? 'bg-oxide-red/5 text-graphite-text border-oxide-red/30'
                        : 'bg-brass/5 text-graphite-text border-brass/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono uppercase text-[10px] font-bold text-brass">
                        [{f.category || 'Architecture'}] · {severity.toUpperCase()}
                      </span>
                      {isResolved ? (
                        <span className="font-mono text-[9px] text-olive-success font-bold uppercase">Resolved</span>
                      ) : isDismissed ? (
                        <span className="font-mono text-[9px] text-graphite-muted font-bold uppercase">Dismissed</span>
                      ) : null}
                    </div>

                    <p className="font-semibold text-xs text-graphite-text">
                      {f.title || f.message}
                    </p>

                    {f.description && f.description !== f.title && (
                      <p className="text-[11px] text-graphite-muted leading-relaxed">
                        {f.description}
                      </p>
                    )}

                    {f.recommendation && (
                      <div className="pt-1 text-[11px] text-signal-cyan font-medium border-t border-slate-200/60">
                        <strong className="text-brass">Fix: </strong>
                        {f.recommendation}
                      </div>
                    )}

                    {!isResolved && !isDismissed && (onResolveFinding || onDismissFinding) && (
                      <div className="flex items-center gap-2 pt-1">
                        {onResolveFinding && (
                          <button
                            type="button"
                            onClick={() => onResolveFinding(f.id)}
                            className="px-2 py-0.5 rounded bg-olive-success/15 text-olive-success font-mono text-[10px] font-bold hover:bg-olive-success/25"
                          >
                            Mark Resolved
                          </button>
                        )}
                        {onDismissFinding && (
                          <button
                            type="button"
                            onClick={() => onDismissFinding(f.id)}
                            className="px-2 py-0.5 rounded bg-slate-200 text-graphite-muted font-mono text-[10px] hover:bg-slate-300"
                          >
                            Dismiss
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>

          <div className="pt-2 border-t border-steel-border flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-mono text-xs text-graphite-muted hover:text-graphite-text uppercase tracking-wider"
            >
              Close Inspector
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
