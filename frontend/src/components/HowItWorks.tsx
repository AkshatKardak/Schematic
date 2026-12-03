/**
 * HowItWorks.tsx — 4-Stage Architecture Walkthrough with Real-Life Diagrams
 * ─────────────────────────────────────────────────────────────────
 * Strict Phase 7 + Fixes 23, 24, 25 + Interactive Stage Navigation:
 * - Tight scroll runway (minHeight derived from stages count: 280vh)
 * - Stages 01–04 advance automatically on scrollProgress with progress rail (01 / 04)
 * - Clickable stage tabs (01–04) & Prev/Next buttons guarantee stages 2, 3, 4 are always accessible
 * - Fix 23: Flex column with explicit gap-y-6, min-h-[44px], no space-y-* overlap
 * - Fix 24: Unclipped header row flowing above diagram with clear mb-4 and overflow-hidden diagram panel
 * - Fix 25: Real-life production architecture diagrams (E-Commerce Checkout, K8s Cloud, Black Friday Failover, 3D Docs Embed)
 * - Industrial Blueprint Ink aesthetic, solid surfaces, no glassmorphism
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
    body: 'Real-Life E-Commerce Example: Write your system as plain language or structured schemas. Schematic parses your requirements into an AST without manual 3D keyframing.',
    detail: 'Requirement Ingress → API Gateway validates JWT → Stock Service queries DB → Alert Sentry triggers.',
    badge: 'DOCS-AS-CODE AST',
    metricChip: 'PARSER: AST v2.4 (SCHEMA COMPILER)',
    specSnippet: 'input.spec.parse({ syntax: "markdown", autoInfer: true }) -> 4 nodes, 3 conduits',
    statLabel: 'INGESTION LATENCY',
    statValue: '< 12ms AST GENERATION',
  },
  {
    num: '02',
    label: 'GENERATE',
    title: 'Automated 3D Topology Assembly',
    body: 'Real-Life Cloud Infrastructure: The engine maps Edge CDN, K8s Ingress, microservice pods, and Redis onto a deterministic 3D Catmull-Rom vector topology in real time.',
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
    body: 'Real-Life Outage Simulation: Simulate Black Friday surges and payment gateway timeouts. Schematic highlights bottlenecks, trips circuit breakers, and routes traffic to backup DLQs.',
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
    body: 'Real-Life Documentation: Embed interactive 3D living explainers into Notion, Confluence, or GitHub. Audiences explore architectures with zero video rendering required.',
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
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const isManualClickRef = useRef<number | null>(null)
  const reducedMotion = useReducedMotion()

  const runwayHeightVh = Math.max(100, STAGES.length * 70) // 4 stages = 280vh

  useEffect(() => {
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

      // Only clear manual override if not actively within smooth-scroll duration
      if (!isManualClickRef.current) {
        setSelectedIdx(null)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [reducedMotion])

  // Active index: manual selection takes precedence if clicked, otherwise scroll progress
  const scrolledIdx = Math.min(STAGES.length - 1, Math.floor(scrollProgress * STAGES.length))
  const activeIdx = selectedIdx !== null ? selectedIdx : scrolledIdx
  const activeStage = STAGES[activeIdx]

  const handleStageClick = (idx: number) => {
    setSelectedIdx(idx)
    if (isManualClickRef.current) clearTimeout(isManualClickRef.current)
    isManualClickRef.current = window.setTimeout(() => {
      isManualClickRef.current = null
    }, 700)

    if (containerRef.current) {
      const el = containerRef.current
      const scrollableDistance = el.offsetHeight - window.innerHeight
      if (scrollableDistance > 0) {
        const stageProgress = (idx + 0.3) / STAGES.length
        const targetScroll = window.scrollY + el.getBoundingClientRect().top + stageProgress * scrollableDistance
        window.scrollTo({ top: targetScroll, behavior: 'smooth' })
      }
    }
  }

  const handlePrevStage = () => {
    const nextIdx = Math.max(0, activeIdx - 1)
    handleStageClick(nextIdx)
  }

  const handleNextStage = () => {
    const nextIdx = Math.min(STAGES.length - 1, activeIdx + 1)
    handleStageClick(nextIdx)
  }

  return (
    <section
      ref={containerRef}
      id="how-it-works"
      className="relative z-20 bg-transparent border-t border-chalk-line/20 text-chalk-line"
      style={{
        minHeight: reducedMotion ? 'auto' : `${runwayHeightVh}vh`,
      }}
      aria-label="How Schematic Works"
    >
      {/* Sticky Viewport Stage with vertical padding and responsive fit */}
      <div className="sticky top-0 min-h-screen py-8 md:py-12 w-full flex flex-col justify-center px-6 md:px-16 lg:px-24 overflow-hidden">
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
                  height: `${Math.min(100, Math.max(10, ((activeIdx + 1) / STAGES.length) * 100))}%`,
                }}
              />
            </div>
            <span className="font-mono text-[8px] uppercase tracking-widest text-chalk-line/40 rotate-90 mt-2">
              SCROLL
            </span>
          </aside>
        )}

        <div className="max-w-6xl mx-auto w-full">
          {/* Section Header in Translucent Panel */}
          <div className="mb-4 md:mb-6 rounded-sm bg-blueprint-ink/75 backdrop-blur-md border border-chalk-line/15 p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="h-2 w-2 rounded-full bg-brass" />
              <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
                PROCESS &amp; WORKFLOW
              </span>
            </div>
            <h2 className="font-display font-bold text-2xl md:text-3xl lg:text-4xl uppercase tracking-tight text-chalk-line">
              How Schematic Works.
            </h2>
            <p className="font-display text-xs md:text-sm text-chalk-line/80 mt-1 max-w-xl">
              From raw requirement text to interactive 3D explainers in four deterministic stages.
            </p>
          </div>

          {/* Interactive Stepper with Thin Brass Vertical Connector */}
          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 md:gap-10 items-center">
            {/* Left: Stages List with Vertical Connector that grows downward (Fix 23) */}
            <div className="relative pl-8 pr-4 py-3 md:py-4 rounded-sm bg-blueprint-ink/75 backdrop-blur-md border border-chalk-line/15">
              {/* Background connector track */}
              <div
                data-testid="stage-connector-track"
                className="absolute left-2 top-3 bottom-3 w-px bg-chalk-line/15 pointer-events-none"
                aria-hidden="true"
              />
              {/* Thin brass vertical connector that grows downward */}
              <div
                data-testid="stage-connector-active"
                className="absolute left-2 top-3 w-px bg-brass origin-top transition-all duration-150 pointer-events-none"
                style={{
                  height: `${Math.min(100, ((activeIdx + 1) / STAGES.length) * 100)}%`,
                }}
                aria-hidden="true"
              />

              {/* Flex column with explicit gap-y-6, interactive buttons */}
              <div className="flex flex-col gap-y-6" role="tablist" aria-label="Architecture stages">
                {STAGES.map((s, idx) => {
                  const isCurrent = activeIdx === idx
                  const isPassed = activeIdx >= idx

                  return (
                    <button
                      type="button"
                      key={s.num}
                      onClick={() => handleStageClick(idx)}
                      data-testid={`stage-item-${s.num}`}
                      role="tab"
                      aria-selected={isCurrent}
                      className={`relative flex items-center gap-3 w-full text-left min-h-[44px] py-2 px-1 transition-all duration-200 select-none cursor-pointer rounded-sm hover:text-brass focus:outline-none focus-visible:ring-1 focus-visible:ring-brass ${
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
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Right: Active Stage Display Card (Fix 24 & Fix 25) */}
            <div
              className="rounded-sm border border-chalk-line/25 bg-blueprint-ink/80 backdrop-blur-md p-5 md:p-6 shadow-lg flex flex-col justify-between"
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

              {/* Quick Interactive Stepper Controls (Prev / Next) */}
              <div className="flex items-center justify-between border-t border-chalk-line/10 pt-3 mt-3 shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevStage}
                    disabled={activeIdx === 0}
                    data-testid="stage-prev-btn"
                    className="px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider border border-chalk-line/20 rounded-sm text-chalk-line/80 hover:text-brass hover:border-brass/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    aria-label="Previous stage"
                  >
                    ← PREV
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStage}
                    disabled={activeIdx === STAGES.length - 1}
                    data-testid="stage-next-btn"
                    className="px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider border border-chalk-line/20 rounded-sm text-chalk-line/80 hover:text-brass hover:border-brass/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    aria-label="Next stage"
                  >
                    NEXT →
                  </button>
                </div>
                <div className="font-mono text-[11px] text-chalk-line/50">
                  STAGE <span className="text-brass font-bold">{activeStage.num}</span> OF 04
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
