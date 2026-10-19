/**
 * HowItWorks.tsx — 4-Stage Architecture Walkthrough
 * ─────────────────────────────────────────────────────────────────
 * Strict Phase 7 + Fixes 23, 24, 25:
 * - Tight scroll runway (minHeight derived from stages count: 280vh)
 * - Stages 01–04 advance on scrollProgress with progress rail (01 / 04)
 * - Fix 23: Flex column with explicit gap-y-6, min-h-[44px], no space-y-* overlap
 * - Fix 24: Unclipped header row flowing above diagram with clear mb-4 and overflow-hidden diagram panel
 * - Fix 25: Distinct creative designs per stage with GSAP power2.out entrance and rich supporting specs/chips
 * - Industrial Blueprint Ink aesthetic, no glassmorphism, solid surfaces
 */

import { useState, useEffect, useRef } from 'react'
import useReducedMotion from '../hooks/useReducedMotion'
import {
  DescribeStageDiagram,
  GenerateStageDiagram,
  SimulateStageDiagram,
  PublishStageDiagram,
} from './stageDiagrams'

export interface Stage {
  num: string
  label: string
  title: string
  body: string
  detail: string
  badge: string
  metricChip: string
  specSnippet: string
  statLabel: string
  statValue: string
}

export const STAGES: Stage[] = [
  {
    num: '01',
    label: 'DESCRIBE',
    title: 'Write Plain Language Requirements',
    body: 'Write your system as plain language stages or import Markdown and OpenAPI specs. Schematic parses your requirements into an AST without manual 3D keyframing.',
    detail: 'Requirement Ingress → API Gateway validates JWT → Stock Service queries DB → Alert Sentry triggers.',
    badge: 'DOCS-AS-CODE AST',
    metricChip: 'PARSER: AST v2.4 (OpenAPI 3.1 + Markdown)',
    specSnippet: 'input.spec.parse({ syntax: "markdown", autoInfer: true }) -> 4 nodes, 3 conduits',
    statLabel: 'INGESTION LATENCY',
    statValue: '< 12ms AST GENERATION',
  },
  {
    num: '02',
    label: 'GENERATE',
    title: 'Automated 3D Topology Assembly',
    body: 'The engine maps stages, actors, and databases onto a deterministic 3D Catmull-Rom vector topology automatically. Choose from 8 architectural flow templates that assemble in real time.',
    detail: 'Pre-computed parametric splines position nodes and route vector wireframes in space.',
    badge: 'CATMULL-ROM SPLINE',
    metricChip: 'TOPOLOGY: CATMULL-ROM PARAMETRIC SPLINE',
    specSnippet: 'spline.sample(t => [x, y, z]) | 8 parametric topology presets',
    statLabel: 'MESH RENDER',
    statValue: '60 FPS DETERMINISTIC',
  },
  {
    num: '03',
    label: 'SIMULATE',
    title: 'Live Anomaly & SPOF Resilience',
    body: 'Run simulated traffic surges and node failures directly across the living graph. Schematic highlights bottlenecks, evaluates recovery queues, and scores system health.',
    detail: 'Detect single points of failure (SPOF) and latency spikes before production deployment.',
    badge: 'HEALTH RADAR & HEALING',
    metricChip: 'RESILIENCE: CHAOS & SPOF RADAR ACTIVE',
    specSnippet: 'simulateFailure("auth-svc", inject: "partition_500ms") -> autoHeal: true',
    statLabel: 'PACKET PRESERVATION',
    statValue: '99.4% FAULT TOLERANCE',
  },
  {
    num: '04',
    label: 'PUBLISH',
    title: '1-Click Embed & Spatial Presentation',
    body: 'Publish a self-contained explainer link or embed an interactive iframe into your documentation. Audiences scroll through the living system with zero video rendering required.',
    detail: 'Measure audience engagement with granular stage drop-off and scroll completion analytics.',
    badge: '1-CLICK EMBED & VR',
    metricChip: 'EMBED: ZERO-IFRAME-LAG HTML5 / WEBGL',
    specSnippet: '<iframe src="https://schematic.live/embed/scene_482" width="100%" height="600" />',
    statLabel: 'CLIENT OVERHEAD',
    statValue: '0 SERVER RENDERS REQUIRED',
  },
]

function renderStageDiagram(index: number, reducedMotion: boolean) {
  switch (index) {
    case 0:
      return <DescribeStageDiagram isActive={true} reducedMotion={reducedMotion} />
    case 1:
      return <GenerateStageDiagram isActive={true} reducedMotion={reducedMotion} />
    case 2:
      return <SimulateStageDiagram isActive={true} reducedMotion={reducedMotion} />
    case 3:
      return <PublishStageDiagram isActive={true} reducedMotion={reducedMotion} />
    default:
      return null
  }
}

export default function HowItWorks() {
  const containerRef = useRef<HTMLElement>(null)
  const [scrollProgress, setScrollProgress] = useState(0)
  const reducedMotion = useReducedMotion()

  const runwayHeightVh = Math.max(100, STAGES.length * 70) // 4 stages = 280vh

  useEffect(() => {
    if (reducedMotion) return

    const handleScroll = () => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const scrollableDistance = el.offsetHeight - window.innerHeight
      if (scrollableDistance <= 0) {
        setScrollProgress(0)
        return
      }

      const progress = Math.min(Math.max(-rect.top / scrollableDistance, 0), 1)
      setScrollProgress(progress)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [reducedMotion])

  const activeIdx = Math.min(STAGES.length - 1, Math.floor(scrollProgress * STAGES.length))
  const activeStage = STAGES[activeIdx]

  return (
    <section
      ref={containerRef}
      id="how-it-works"
      className="relative z-20 bg-blueprint-ink border-t border-chalk-line/20 text-chalk-line"
      style={{
        minHeight: reducedMotion ? 'auto' : `${runwayHeightVh}vh`,
      }}
      aria-label="How Schematic Works"
    >
      {/* Sticky Viewport Stage (no trailing gap, overflow hidden) */}
      <div className="sticky top-0 h-screen w-full flex flex-col justify-center px-6 md:px-16 lg:px-24 overflow-hidden">
        {/* Right-Side Intentional Progress Rail Affordance */}
        {!reducedMotion && (
          <aside
            className="hidden md:flex absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 flex-col items-center gap-2 z-10 pointer-events-none select-none"
            aria-hidden="true"
          >
            <span className="font-mono text-[11px] text-brass font-bold tracking-widest">
              {activeStage.num}
              <span className="text-chalk-line/30 ml-0.5">/ 04</span>
            </span>
            <div className="h-24 w-0.5 bg-chalk-line/15 rounded-full relative overflow-hidden">
              <div
                className="absolute top-0 left-0 w-full bg-brass rounded-full transition-all duration-75"
                style={{
                  height: `${Math.min(100, Math.max(10, scrollProgress * 100))}%`,
                }}
              />
            </div>
            <span className="font-mono text-[8px] uppercase tracking-widest text-chalk-line/40 rotate-90 mt-2">
              SCROLL
            </span>
          </aside>
        )}

        <div className="max-w-6xl mx-auto w-full">
          {/* Section Header (compact margins to prevent vertical overflow) */}
          <div className="mb-4 md:mb-6 border-b border-chalk-line/10 pb-3">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="h-2 w-2 rounded-full bg-brass" />
              <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
                PROCESS &amp; WORKFLOW
              </span>
            </div>
            <h2 className="font-display font-bold text-2xl md:text-3xl lg:text-4xl uppercase tracking-tight text-chalk-line">
              How Schematic Works.
            </h2>
            <p className="font-display text-xs md:text-sm text-chalk-line/70 mt-1 max-w-xl">
              From raw requirement text to interactive 3D explainers in four deterministic stages.
            </p>
          </div>

          {/* Interactive Stepper with Thin Brass Vertical Connector */}
          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 md:gap-10 items-center">
            {/* Left: Stages List with Vertical Connector that grows downward (Fix 23) */}
            <div className="relative pl-8 py-2 md:py-4">
              {/* Background connector track */}
              <div
                data-testid="stage-connector-track"
                className="absolute left-2 top-3 bottom-3 w-px bg-chalk-line/15 pointer-events-none"
                aria-hidden="true"
              />
              {/* Thin brass vertical connector that grows downward on scroll */}
              <div
                data-testid="stage-connector-active"
                className="absolute left-2 top-3 w-px bg-brass origin-top transition-all duration-150 pointer-events-none"
                style={{
                  height: reducedMotion ? '100%' : `${Math.min(100, scrollProgress * 100)}%`,
                }}
                aria-hidden="true"
              />

              {/* Flex column with explicit gap-y-6, no space-y-* mix */}
              <div className="flex flex-col gap-y-6">
                {STAGES.map((s, idx) => {
                  const isCurrent = activeIdx === idx
                  const isPassed = activeIdx >= idx

                  return (
                    <div
                      key={s.num}
                      data-testid={`stage-item-${s.num}`}
                      className={`relative flex items-center gap-3 min-h-[44px] py-2 px-1 transition-colors duration-200 select-none ${
                        isCurrent ? 'text-brass font-bold' : isPassed ? 'text-chalk-line' : 'text-chalk-line/40'
                      }`}
                    >
                      {/* Node Dot in isolated stacking context, centered over connector track */}
                      <span
                        className={`absolute -left-6 top-1/2 -translate-y-1/2 z-10 h-2.5 w-2.5 rounded-full border transition-all duration-200 shrink-0 ${
                          isCurrent
                            ? 'bg-brass border-brass scale-125 ring-2 ring-brass/25'
                            : isPassed
                            ? 'bg-chalk-line/40 border-chalk-line/60'
                            : 'bg-blueprint-ink border-chalk-line/20'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs tracking-wider shrink-0">{s.num}</span>
                      <span className="font-display text-xs uppercase tracking-widest shrink-0">{s.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right: Active Stage Display Card (Fix 24 & Fix 25) */}
            <div
              className="rounded-sm border border-chalk-line/25 bg-blueprint-ink p-5 md:p-6 shadow-lg flex flex-col justify-between"
              data-testid="stage-display-card"
            >
              {/* Header row: owns its space, flows cleanly above diagram without clipping */}
              <div className="flex items-center justify-between border-b border-chalk-line/10 pb-3 mb-4 shrink-0 gap-3">
                <span
                  className="font-mono text-xs md:text-sm uppercase tracking-widest text-brass font-bold truncate"
                  data-testid="stage-header-title"
                >
                  STAGE {activeStage.num} // {activeStage.label}
                </span>
                <span
                  className="font-mono text-[10px] uppercase tracking-widest text-signal-cyan border border-signal-cyan/30 px-2 py-0.5 rounded-sm shrink-0 whitespace-nowrap bg-signal-cyan/5"
                  data-testid="stage-header-badge"
                >
                  {activeStage.badge}
                </span>
              </div>

              {/* Metric Chip & Stat Value Row (Fix 25 supporting content) */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 font-mono text-[11px] shrink-0">
                <span className="text-brass bg-brass/10 border border-brass/25 px-2 py-0.5 rounded-sm">
                  {activeStage.metricChip}
                </span>
                <span className="text-signal-cyan/90 bg-signal-cyan/10 border border-signal-cyan/20 px-2 py-0.5 rounded-sm">
                  <span className="text-chalk-line/50 mr-1">{activeStage.statLabel}:</span>
                  <span className="font-bold">{activeStage.statValue}</span>
                </span>
              </div>

              {/* Stage Diagram Graphic with defined min-height and overflow-hidden (Fix 24) */}
              <div
                className="rounded-sm border border-chalk-line/15 bg-blueprint-ink/90 p-3 mb-4 min-h-[170px] md:min-h-[190px] flex items-center justify-center overflow-hidden shrink-0"
                data-testid="stage-diagram-container"
              >
                <div key={activeIdx} className="w-full flex items-center justify-center">
                  {renderStageDiagram(activeIdx, reducedMotion)}
                </div>
              </div>

              {/* Title & Body (concise, <= 2 sentences) */}
              <div className="mb-3 shrink-0">
                <h3 className="font-display font-bold text-base md:text-lg uppercase tracking-tight text-blueprint-paper mb-1.5">
                  {activeStage.title}
                </h3>
                <p className="font-display text-xs md:text-sm text-chalk-line/80 leading-relaxed">
                  {activeStage.body}
                </p>
              </div>

              {/* Spec / Code Snippet box (Fix 25 supporting content) */}
              <div className="bg-blueprint-ink/90 border border-chalk-line/15 rounded-sm px-3 py-1.5 font-mono text-[11px] text-chalk-line/80 mb-3 flex items-center gap-2 overflow-x-auto shrink-0">
                <span className="text-signal-cyan select-none">$</span>
                <code className="text-blueprint-paper/90 whitespace-nowrap">{activeStage.specSnippet}</code>
              </div>

              {/* Technical Detail / Execution Trace */}
              <div className="border-t border-chalk-line/10 pt-2.5 font-mono text-[11px] text-chalk-line/60 leading-relaxed shrink-0">
                <span className="text-brass font-bold block mb-0.5">EXECUTION TRACE:</span>
                {activeStage.detail}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
