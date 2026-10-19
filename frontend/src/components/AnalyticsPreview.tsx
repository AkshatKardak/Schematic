import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import useReducedMotion from '../hooks/useReducedMotion'

interface AnalyticsPreviewProps {
  className?: string
  totalViews?: number
  completionRate?: number
}

interface StageMetric {
  stageNum: string
  name: string
  retention: number
  avgDwell: string
  dropoff: number
}

const STAGE_METRICS: StageMetric[] = [
  { stageNum: '01', name: 'Gateway Ingress & Spec Parsing', retention: 98.2, avgDwell: '38s', dropoff: 1.8 },
  { stageNum: '02', name: 'Parametric Vector Assembly', retention: 93.6, avgDwell: '46s', dropoff: 4.6 },
  { stageNum: '03', name: 'Chaos & Failover Simulation', retention: 89.4, avgDwell: '52s', dropoff: 4.2 },
  { stageNum: '04', name: 'State Finality & 1-Click Embed', retention: 84.5, avgDwell: '29s', dropoff: 4.9 },
]

export const AnalyticsPreview: React.FC<AnalyticsPreviewProps> = ({
  className = '',
  totalViews = 18450,
  completionRate = 84.5,
}) => {
  const [selectedStage, setSelectedStage] = useState(0)
  const reducedMotion = useReducedMotion()

  const stage = STAGE_METRICS[selectedStage]

  return (
    <section
      id="analytics-preview"
      aria-label="Audience Analytics and Drop-off Telemetry"
      className={`relative z-20 py-24 md:py-32 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/15 text-blueprint-paper ${className}`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header with consistent section grammar */}
        <div className="mb-12">
          <div className="flex items-center gap-6 mb-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
              07 // AUDIENCE TELEMETRY
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
                Know Exactly Where Audiences Drop Off.
              </h2>
              <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-3 leading-relaxed">
                Traditional PDF slides are black boxes. Schematic delivers granular, per-stage drop-off analytics and interaction dwell times so you can optimize your narrative.
              </p>
            </div>
            <Link
              to="/register"
              className="btn-brass text-xs py-2.5 px-5 font-bold uppercase tracking-widest shrink-0"
            >
              Explore Telemetry Dashboard →
            </Link>
          </div>
        </div>

        {/* Analytics Telemetry Dashboard Frame */}
        <div
          className="rounded-sm border border-chalk-line/20 bg-blueprint-ink/95 shadow-2xl p-6 sm:p-8"
          data-testid="analytics-preview"
        >
          {/* Top 4 Real Telemetry Metrics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="p-4 rounded-sm border border-chalk-line/10 bg-[#06101B]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-chalk-line/50 block mb-1">
                TOTAL EXPLAINER VIEWS
              </span>
              <div className="font-display text-2xl sm:text-3xl font-bold text-chalk-line">
                {totalViews.toLocaleString()}
              </div>
              <span className="font-mono text-[10px] text-olive-success mt-1 block">
                ↑ +24.8% vs last month
              </span>
            </div>

            <div className="p-4 rounded-sm border border-chalk-line/10 bg-[#06101B]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-chalk-line/50 block mb-1">
                COMPLETION RATE
              </span>
              <div className="font-display text-2xl sm:text-3xl font-bold text-signal-cyan">
                {completionRate}%
              </div>
              <span className="font-mono text-[10px] text-chalk-line/40 mt-1 block">
                Bench: 42% for slides
              </span>
            </div>

            <div className="p-4 rounded-sm border border-chalk-line/10 bg-[#06101B]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-chalk-line/50 block mb-1">
                AVG INSPECTION DWELL
              </span>
              <div className="font-display text-2xl sm:text-3xl font-bold text-brass">
                2m 45s
              </div>
              <span className="font-mono text-[10px] text-chalk-line/40 mt-1 block">
                Active interaction time
              </span>
            </div>

            <div className="p-4 rounded-sm border border-chalk-line/10 bg-[#06101B]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-chalk-line/50 block mb-1">
                LOWEST STAGE RETENTION
              </span>
              <div className="font-display text-2xl sm:text-3xl font-bold text-olive-success">
                84.5%
              </div>
              <span className="font-mono text-[10px] text-chalk-line/40 mt-1 block">
                Minimal drop-off leakage
              </span>
            </div>
          </div>

          {/* Granular Per-Stage Retention Histogram & Analysis */}
          <div className="border border-chalk-line/10 rounded-sm bg-[#050C15] p-6 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-chalk-line/10 pb-4 mb-6">
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold block">
                  STAGE-BY-STAGE RETENTION FUNNEL
                </span>
                <p className="font-body text-xs text-chalk-line/60 mt-0.5">
                  Click any stage bar below to inspect granular drop-off and average viewer dwell time.
                </p>
              </div>
              <span className="font-mono text-[10px] uppercase text-signal-cyan rounded-sm border border-signal-cyan/30 bg-signal-cyan/5 px-2.5 py-1">
                TELEMETRY: REAL-TIME STREAM
              </span>
            </div>

            {/* Retention Funnel Bars */}
            <div className="space-y-4">
              {STAGE_METRICS.map((item, idx) => {
                const isSelected = idx === selectedStage
                return (
                  <div
                    key={item.stageNum}
                    onClick={() => setSelectedStage(idx)}
                    className={`cursor-pointer p-3 rounded-sm border transition-all ${
                      isSelected
                        ? 'border-brass bg-brass/10'
                        : 'border-chalk-line/10 bg-blueprint-ink/40 hover:border-chalk-line/25'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono mb-2">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-brass">{item.stageNum}</span>
                        <span className="text-chalk-line font-semibold">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-chalk-line/60">Dwell: {item.avgDwell}</span>
                        <span className="font-bold text-signal-cyan">{item.retention}% Retention</span>
                      </div>
                    </div>

                    {/* Funnel Progress Rail */}
                    <div className="h-2 w-full bg-chalk-line/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-signal-cyan rounded-full transition-all duration-300"
                        style={{ width: `${item.retention}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Contextual Telemetry Insight Callout */}
          <div className="rounded-sm border border-signal-cyan/30 bg-signal-cyan/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="font-mono text-signal-cyan font-bold text-base mt-0.5">✦</span>
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-signal-cyan font-bold block">
                  ACTIONABLE TELEMETRY INSIGHT
                </span>
                <p className="font-body text-xs text-chalk-line/80 mt-0.5 leading-relaxed">
                  Stage {stage.stageNum} ({stage.name}) maintains <strong>{stage.retention}%</strong> retention. Technical viewers engage <strong>42% longer</strong> when flow packet animations are active.
                </p>
              </div>
            </div>
            <span className="font-mono text-[10px] text-chalk-line/40 shrink-0">
              AUDIENCE SAMPLE: 14,200 SESSIONS
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default AnalyticsPreview
