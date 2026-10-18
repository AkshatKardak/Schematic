/**
 * HowItWorks.tsx — 4-Stage Architecture Walkthrough
 * ─────────────────────────────────────────────────────────────────
 * Strict Phase 7 spec:
 * - Sticky 400vh container
 * - Stages 01–04 advance on scrollProgress
 * - Thin brass vertical connector grows downward
 * - Body: concise Space Grotesk 400 (never more than 2–3 sentences)
 * - Industrial Blueprint Ink aesthetic, no glassmorphism, solid surfaces
 */

import { useState, useEffect, useRef } from 'react'
import useReducedMotion from '../hooks/useReducedMotion'

interface Stage {
  num: string
  label: string
  title: string
  body: string
  detail: string
  badge: string
}

const STAGES: Stage[] = [
  {
    num: '01',
    label: 'DESCRIBE',
    title: 'Write Plain Language Requirements',
    body: 'Write your system as plain language stages or import Markdown and OpenAPI specs. Schematic parses your requirements into an AST without manual 3D keyframing.',
    detail: 'Requirement Ingress → API Gateway validates JWT → Stock Service queries DB → Alert Sentry triggers.',
    badge: 'DOCS-AS-CODE AST',
  },
  {
    num: '02',
    label: 'GENERATE',
    title: 'Automated 3D Topology Assembly',
    body: 'The engine maps stages, actors, and databases onto a deterministic 3D Catmull-Rom vector topology automatically. Choose from 8 architectural flow templates that assemble in real time.',
    detail: 'Pre-computed parametric splines position nodes and route vector wireframes in space.',
    badge: 'CATMULL-ROM SPLINE',
  },
  {
    num: '03',
    label: 'SIMULATE',
    title: 'Live Anomaly & SPOF Resilience',
    body: 'Run simulated traffic surges and node failures directly across the living graph. Schematic highlights bottlenecks, evaluates recovery queues, and scores system health.',
    detail: 'Detect single points of failure (SPOF) and latency spikes before production deployment.',
    badge: 'HEALTH RADAR & HEALING',
  },
  {
    num: '04',
    label: 'PUBLISH',
    title: '1-Click Embed & Spatial Presentation',
    body: 'Publish a self-contained explainer link or embed an interactive iframe into your documentation. Audiences scroll through the living system with zero video rendering required.',
    detail: 'Measure audience engagement with granular stage drop-off and scroll completion analytics.',
    badge: '1-CLICK EMBED & VR',
  },
]

function StageDiagram({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-auto" fill="none" role="img" aria-label="Step 1 AST Ingestion diagram">
        <rect x="10" y="15" width="300" height="110" rx="2" fill="#0E2238" stroke="#30465C" strokeWidth="1" strokeDasharray="3 3" />
        <text x="24" y="42" fill="#A67C3D" fontSize="10" fontFamily="monospace" fontWeight="bold">REQUIREMENT PROMPT &gt;</text>
        <rect x="24" y="55" width="272" height="14" rx="2" fill="#4CB8C4" fillOpacity="0.15" />
        <text x="32" y="66" fill="#C9D6E3" fontSize="9" fontFamily="monospace">Ingress Gateway -&gt; Stock Svc -&gt; DB</text>
        <rect x="24" y="78" width="180" height="12" rx="2" fill="#A67C3D" fillOpacity="0.1" />
        <text x="32" y="87" fill="#A67C3D" fontSize="8" fontFamily="monospace">AST Extracted: 4 Nodes, 3 Conduits</text>
        <circle cx="280" cy="100" r="4" fill="#4CB8C4" />
      </svg>
    )
  }

  if (index === 1) {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-auto" fill="none" role="img" aria-label="Step 2 Catmull-Rom topology diagram">
        <path d="M 30 70 Q 110 20 180 70 T 290 70" stroke="#30465C" strokeWidth="1.5" />
        <path d="M 30 70 Q 110 20 180 70 T 290 70" stroke="#A67C3D" strokeWidth="2" strokeDasharray="6 6" />
        <circle cx="30" cy="70" r="9" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2" />
        <circle cx="110" cy="45" r="11" fill="#0E2238" stroke="#A67C3D" strokeWidth="2" />
        <circle cx="180" cy="70" r="13" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2.5" />
        <circle cx="290" cy="70" r="9" fill="#0E2238" stroke="#6E8B5C" strokeWidth="2" />
      </svg>
    )
  }

  if (index === 2) {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-auto" fill="none" role="img" aria-label="Step 3 Resilience diagram">
        <line x1="40" y1="70" x2="140" y2="70" stroke="#4CB8C4" strokeWidth="2" />
        <line x1="140" y1="70" x2="230" y2="35" stroke="#4CB8C4" strokeWidth="2.5" strokeDasharray="4 4" />
        <line x1="140" y1="70" x2="230" y2="105" stroke="#6E8B5C" strokeWidth="2" />
        <circle cx="40" cy="70" r="9" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2" />
        <circle cx="140" cy="70" r="13" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2.5" />
        <circle cx="230" cy="35" r="11" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2.5" />
        <circle cx="230" cy="105" r="11" fill="#0E2238" stroke="#6E8B5C" strokeWidth="2" />
        <text x="230" y="20" fill="#4CB8C4" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">SPOF ALERT</text>
        <text x="230" y="125" fill="#6E8B5C" fontSize="8" fontFamily="monospace" textAnchor="middle">RETRY QUEUE</text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 320 140" className="w-full h-auto" fill="none" role="img" aria-label="Step 4 Embed and presentation diagram">
      <rect x="20" y="20" width="280" height="100" rx="2" fill="#0E2238" stroke="#6E8B5C" strokeWidth="1.5" />
      <circle cx="36" cy="35" r="3" fill="#A67C3D" />
      <circle cx="46" cy="35" r="3" fill="#4CB8C4" />
      <circle cx="56" cy="35" r="3" fill="#6E8B5C" />
      <text x="75" y="38" fill="#C9D6E3" fontSize="8" fontFamily="monospace">https://schematic.live/embed/scene</text>
      <path d="M 40 80 L 100 60 L 160 85 L 220 55 L 275 80" stroke="#4CB8C4" strokeWidth="2" />
      <circle cx="160" cy="85" r="6" fill="#6E8B5C" />
      <text x="160" y="105" fill="#6E8B5C" fontSize="8" fontFamily="monospace" textAnchor="middle">1080P 60FPS EMBED READY</text>
    </svg>
  )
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
            {/* Left: Stages List with Vertical Connector that grows downward */}
            <div className="relative pl-6 py-1">
              {/* Background connector track */}
              <div className="absolute left-2 top-3 bottom-3 w-px bg-chalk-line/15" />
              {/* Thin brass vertical connector that grows downward on scroll */}
              <div
                className="absolute left-2 top-3 w-px bg-brass origin-top transition-all duration-150"
                style={{
                  height: reducedMotion ? '100%' : `${Math.min(100, scrollProgress * 100)}%`,
                }}
              />

              <div className="space-y-5">
                {STAGES.map((s, idx) => {
                  const isCurrent = activeIdx === idx
                  const isPassed = activeIdx >= idx

                  return (
                    <div
                      key={s.num}
                      className={`relative flex items-center gap-3 transition-colors duration-200 ${
                        isCurrent ? 'text-brass font-bold' : isPassed ? 'text-chalk-line' : 'text-chalk-line/40'
                      }`}
                    >
                      {/* Node Dot */}
                      <span
                        className={`absolute -left-6 top-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border transition-all duration-200 ${
                          isCurrent
                            ? 'bg-brass border-brass scale-125'
                            : isPassed
                            ? 'bg-chalk-line/40 border-chalk-line/60'
                            : 'bg-blueprint-ink border-chalk-line/20'
                        }`}
                      />
                      <span className="font-mono text-xs tracking-wider">{s.num}</span>
                      <span className="font-display text-xs uppercase tracking-widest">{s.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right: Active Stage Display Card */}
            <div className="rounded-sm border border-chalk-line/25 bg-blueprint-ink p-5 md:p-7 shadow-lg">
              <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2.5 mb-3">
                <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
                  STAGE {activeStage.num} // {activeStage.label}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-signal-cyan border border-signal-cyan/30 px-2 py-0.5 rounded-sm">
                  {activeStage.badge}
                </span>
              </div>

              {/* Stage Diagram Graphic */}
              <div className="rounded-sm border border-chalk-line/15 bg-blueprint-ink/90 p-2.5 mb-4 max-h-36 flex items-center justify-center">
                <StageDiagram index={activeIdx} />
              </div>

              {/* Title & Body (concise, <= 2 sentences) */}
              <h3 className="font-display font-bold text-base md:text-lg uppercase tracking-tight text-blueprint-paper mb-1.5">
                {activeStage.title}
              </h3>
              <p className="font-display text-xs md:text-sm text-chalk-line/80 leading-relaxed mb-3">
                {activeStage.body}
              </p>

              {/* Technical Detail */}
              <div className="border-t border-chalk-line/10 pt-2.5 font-mono text-[11px] text-chalk-line/60 leading-relaxed">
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
