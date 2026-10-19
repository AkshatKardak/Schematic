import { useState } from 'react'
import SpatialCard from './SpatialCard'

export default function ProductSection() {
  const [activeFeature, setActiveFeature] = useState(0)

  const features = [
    {
      label: 'LIVING SYSTEM GRAPH',
      title: 'Semantic Graph with Flow Dynamics',
      description:
        'Transform complex distributed systems into an interactive living blueprint. Every node has an architectural type (Gateways, Services, DBs, Queues), every edge has semantic direction, and flow packets travel in real time.',
      metrics: ['Semantic Nodes & Conduits', 'Live Telemetry Packets', 'Deterministic 3D Splines'],
      color: '#4CB8C4',
    },
    {
      label: 'EXPLAINABLE AI COMPILER',
      title: 'Natural Language to System Blueprint',
      description:
        'Describe your platform in plain English or upload OpenAPI, Docker Compose, or Markdown specs. Schematic compiles reviewable blueprints with explicit confidence scoring, source citations, and assumption verification.',
      metrics: ['Source Provenance Citations', 'Confidence Scoring (0–100%)', 'Assumption Review Panel'],
      color: '#A67C3D',
    },
    {
      label: 'HEALTH & RISK RADAR',
      title: 'Deterministic Architecture Health Checks',
      description:
        'Catch architectural anti-patterns before incidents happen. The built-in rule engine detects circular dependencies, single points of failure (SPOF), unowned critical services, and unauthenticated public endpoints.',
      metrics: ['Cycle & SPOF Isolation', 'Severity-Ranked Findings', 'Explainable Score (0–100)'],
      color: '#B55239',
    },
    {
      label: 'REQUIREMENT TRACEABILITY',
      title: 'Full Breadth PRD & ADR Mapping',
      description:
        'Connect product requirements and architectural decision records (ADRs) directly to services, databases, and APIs. View implementation coverage and unmapped requirements at a glance.',
      metrics: ['100% Traceability Matrix', 'ADR Decision Records', 'Missing Implementation Alerts'],
      color: '#6E8B5C',
    },
    {
      label: 'ARCHITECTURE DRIFT DETECTION',
      title: 'Intended vs. Observed Delta Analysis',
      description:
        'Compare your intended architecture model against live deployment snapshots or OpenAPI specs. Spot unrepresented routes, missing services, and unapproved dependency changes.',
      metrics: ['Intended vs Observed Sync', 'Contract Shift Warnings', 'One-Click Reconciliation'],
      color: '#C9D6E3',
    },
    {
      label: 'MULTI-PERSPECTIVE PROJECTIONS',
      title: 'Simulations & Custom Views',
      description:
        'Project the same canonical system model across 9 distinct perspectives: Architecture, Security boundaries, Reliability paths, and Data Flow. Simulate offline, rate-limited, and slow-network resilience.',
      metrics: ['9 View Projections', 'Resilience Simulation Lab', 'A11y Screen Reader Transcripts'],
      color: '#C99A52',
    },
  ]

  return (
    <section
      id="product"
      aria-label="Platform Capabilities and Architecture Intelligence"
      className="relative z-20 py-28 px-6 md:px-12 bg-blueprint-ink/95 border-t border-chalk-line/15 text-blueprint-paper"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header with consistent section grammar */}
        <div className="mb-16">
          <div className="flex items-center gap-6 mb-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
              03 // CAPABILITIES &amp; RADAR
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
          </div>
          <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
            A system is not a static screenshot.
          </h2>
          <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-4 leading-relaxed">
            Static screenshots and 2D diagrams fail when your product is an evolving process. Schematic turns complex requirements, services, and workflows into explainable, living system intelligence.
          </p>
        </div>

        {/* Features & Interactive Inspector Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Feature Selector */}
          <div className="lg:col-span-5 space-y-3">
            {features.map((feat, i) => {
              const isActive = activeFeature === i
              return (
                <button
                  key={feat.label}
                  type="button"
                  onClick={() => setActiveFeature(i)}
                  className={`w-full text-left p-4 sm:p-5 rounded border transition-all duration-200 ${
                    isActive
                      ? 'border-brass bg-brass/10 shadow-lg'
                      : 'border-chalk-line/10 bg-blueprint-ink/40 hover:border-chalk-line/30'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-brass block">
                      {feat.label}
                    </span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-brass animate-pulse" />}
                  </div>
                  <h3 className="font-heading font-bold text-base text-chalk-line uppercase tracking-tight">
                    {feat.title}
                  </h3>
                </button>
              )
            })}
          </div>

          {/* Right Column: Feature Deep Dive Card with Spatial 3D Tilt */}
          <div className="lg:col-span-7">
            <SpatialCard className="rounded border border-chalk-line/20 bg-blueprint-ink/80 p-8 md:p-10 shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between mb-6">
                <span className="font-mono text-xs uppercase tracking-widest text-brass">
                  {features[activeFeature].label}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40 rounded border border-chalk-line/15 px-2 py-1">
                  CANONICAL SYSTEM ENGINE
                </span>
              </div>

              <h3 className="font-heading text-2xl md:text-3xl font-bold uppercase tracking-tight text-chalk-line mb-4">
                {features[activeFeature].title}
              </h3>

              <p className="font-body text-sm text-chalk-line/75 leading-relaxed mb-8">
                {features[activeFeature].description}
              </p>

              {/* Metrics Pills */}
              <div className="flex flex-wrap gap-3 border-t border-chalk-line/10 pt-6">
                {features[activeFeature].metrics.map((m) => (
                  <div
                    key={m}
                    className="flex items-center gap-2 rounded bg-blueprint-ink px-4 py-2 border border-chalk-line/15 font-mono text-xs text-brass"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-brass inline-block" />
                    <span>{m}</span>
                  </div>
                ))}
              </div>
            </SpatialCard>
          </div>
        </div>
      </div>
    </section>
  )
}
