import { useState } from 'react'
import SpatialCard from './SpatialCard'
import useReducedMotion from '../hooks/useReducedMotion'

function RadarVisualizer({ activeFeature }: { activeFeature: number }) {
  const reducedMotion = useReducedMotion()

  return (
    <div className="w-full mb-6 rounded-sm border border-chalk-line/20 bg-[#071322] p-4 relative overflow-hidden select-none">
      {/* Visualizer Header */}
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-signal-cyan animate-pulse" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-chalk-line font-bold">
            ARCHITECTURE RADAR // CAD TELEMETRY
          </span>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-widest text-brass font-bold bg-brass/10 border border-brass/30 px-2 py-0.5 rounded-sm">
          SWEEP ACTIVE · 60 FPS
        </span>
      </div>

      {/* SVG Radar Display */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Radar Circular Sweep */}
        <div className="md:col-span-5 flex items-center justify-center">
          <svg
            viewBox="0 0 160 160"
            className="w-36 h-36 md:w-40 md:h-40 overflow-hidden"
            fill="none"
            role="img"
            aria-label="360 Degree Architecture Radar Sweep"
          >
            {/* Background circular coordinate grid */}
            <circle cx="80" cy="80" r="72" stroke="#30465C" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="80" cy="80" r="50" stroke="#30465C" strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />
            <circle cx="80" cy="80" r="28" stroke="#30465C" strokeWidth="1" strokeDasharray="2 3" opacity="0.4" />

            {/* Crosshair axes */}
            <line x1="80" y1="8" x2="80" y2="152" stroke="#30465C" strokeWidth="1" opacity="0.4" />
            <line x1="8" y1="80" x2="152" y2="80" stroke="#30465C" strokeWidth="1" opacity="0.4" />

            {/* Degree Markings */}
            <text x="80" y="6" fill="#C9D6E3" fontSize="6" fontFamily="monospace" textAnchor="middle" opacity="0.5">000°</text>
            <text x="156" y="82" fill="#C9D6E3" fontSize="6" fontFamily="monospace" opacity="0.5">090°</text>
            <text x="80" y="158" fill="#C9D6E3" fontSize="6" fontFamily="monospace" textAnchor="middle" opacity="0.5">180°</text>
            <text x="4" y="82" fill="#C9D6E3" fontSize="6" fontFamily="monospace" textAnchor="end" opacity="0.5">270°</text>

            {/* Rotating Radar Sweep Beam */}
            <g
              style={{
                transformOrigin: '80px 80px',
                animation: reducedMotion ? 'none' : 'radarSpin 4s linear infinite',
              }}
            >
              <line x1="80" y1="80" x2="80" y2="8" stroke="#4CB8C4" strokeWidth="1.5" />
              {/* Sweep gradient fan */}
              <path
                d="M 80 80 L 80 8 A 72 72 0 0 0 30 28 Z"
                fill="#4CB8C4"
                fillOpacity="0.12"
              />
            </g>

            {/* Detected Component Blips */}
            <circle cx="56" cy="48" r="3.5" fill="#4CB8C4" className="animate-ping" style={{ animationDuration: '2s' }} />
            <circle cx="56" cy="48" r="2.5" fill="#4CB8C4" />
            <circle cx="115" cy="55" r="3" fill="#A67C3D" />
            <circle cx="105" cy="115" r="3" fill="#6E8B5C" />
            <circle cx="50" cy="105" r="2.5" fill="#C9D6E3" />
          </svg>
        </div>

        {/* Dynamic Topology & Telemetry Readout */}
        <div className="md:col-span-7 flex flex-col justify-center space-y-2.5 font-mono text-xs">
          {activeFeature === 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-chalk-line/70 border-b border-chalk-line/10 pb-1">
                <span>SEMANTIC FLOW</span>
                <span className="text-signal-cyan font-bold">14,200 PKTS / SEC</span>
              </div>
              <div className="bg-[#0A1D30] p-2 rounded-sm border border-chalk-line/15 text-[11px] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Edge Ingress → Gateway:</span>
                  <span className="text-signal-cyan">0.8ms (OK)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Gateway → Order Cluster:</span>
                  <span className="text-brass">1.2ms (OK)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Order Cluster → Redis:</span>
                  <span className="text-signal-cyan">0.4ms (OK)</span>
                </div>
              </div>
            </div>
          )}

          {activeFeature === 1 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-chalk-line/70 border-b border-chalk-line/10 pb-1">
                <span>COMPILER VERIFICATION</span>
                <span className="text-brass font-bold">100% PROVENANCE</span>
              </div>
              <div className="bg-[#0A1D30] p-2 rounded-sm border border-chalk-line/15 text-[11px] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Source Spec Parsing:</span>
                  <span className="text-signal-cyan">VALID AST v2.4</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Synthesized Nodes:</span>
                  <span className="text-chalk-line">8 Services Verified</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Confidence Score:</span>
                  <span className="text-brass font-bold">98.4% (Review Ready)</span>
                </div>
              </div>
            </div>
          )}

          {activeFeature === 2 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-chalk-line/70 border-b border-chalk-line/10 pb-1">
                <span>HEALTH RADAR CHECKS</span>
                <span className="text-signal-cyan font-bold">SCORE: 96 / 100</span>
              </div>
              <div className="bg-[#0A1D30] p-2 rounded-sm border border-chalk-line/15 text-[11px] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Single Point of Failure (SPOF):</span>
                  <span className="text-signal-cyan font-bold">0 ISOLATED</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Circular Dependency Cycles:</span>
                  <span className="text-signal-cyan font-bold">0 DETECTED</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Unauthenticated Endpoints:</span>
                  <span className="text-brass font-bold">0 DEFECTS</span>
                </div>
              </div>
            </div>
          )}

          {activeFeature === 3 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-chalk-line/70 border-b border-chalk-line/10 pb-1">
                <span>TRACEABILITY MAPPING</span>
                <span className="text-brass font-bold">100% COVERAGE</span>
              </div>
              <div className="bg-[#0A1D30] p-2 rounded-sm border border-chalk-line/15 text-[11px] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">PRD-REQ-01 (Auth):</span>
                  <span className="text-signal-cyan">Mapped → Gateway</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">PRD-REQ-02 (Payments):</span>
                  <span className="text-signal-cyan">Mapped → Stripe Svc</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">ADR-004 (Event Bus):</span>
                  <span className="text-brass">Mapped → Kafka Clust</span>
                </div>
              </div>
            </div>
          )}

          {activeFeature === 4 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-chalk-line/70 border-b border-chalk-line/10 pb-1">
                <span>INTENDED VS OBSERVED</span>
                <span className="text-signal-cyan font-bold">IN SYNC</span>
              </div>
              <div className="bg-[#0A1D30] p-2 rounded-sm border border-chalk-line/15 text-[11px] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Intended Architecture:</span>
                  <span className="text-chalk-line">14 Microservices</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Observed Cluster State:</span>
                  <span className="text-chalk-line">14 Microservices</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Contract Drift Delta:</span>
                  <span className="text-signal-cyan font-bold">0.00% DRIFT</span>
                </div>
              </div>
            </div>
          )}

          {activeFeature === 5 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-chalk-line/70 border-b border-chalk-line/10 pb-1">
                <span>9 PROJECTION PLANES</span>
                <span className="text-brass font-bold">REAL-TIME CAD</span>
              </div>
              <div className="bg-[#0A1D30] p-2 rounded-sm border border-chalk-line/15 text-[11px] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Security Boundary:</span>
                  <span className="text-signal-cyan">VPC Isolation Layer</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Reliability Path:</span>
                  <span className="text-brass">Active Multi-Region DLQ</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-chalk-line/60">Data Flow Path:</span>
                  <span className="text-chalk-line">Zero Bottlenecks</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes radarSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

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
        'Describe your platform in plain English or import Docker Compose, architecture specs, or Markdown. Schematic compiles reviewable blueprints with explicit confidence scoring, source citations, and assumption verification.',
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
        'Compare your intended architecture model against live deployment snapshots or schema contracts. Spot unrepresented routes, missing services, and unapproved dependency changes.',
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
      className="relative z-20 py-28 px-6 md:px-12 bg-transparent border-t border-chalk-line/15 text-blueprint-paper"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header with consistent section grammar in translucent scrim */}
        <div className="mb-12 rounded-sm bg-blueprint-ink/75 backdrop-blur-md border border-chalk-line/15 p-6 sm:p-8">
          <div className="flex items-center gap-6 mb-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
              CAPABILITIES &amp; RADAR
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
          </div>
          <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
            A system is not a static screenshot.
          </h2>
          <p className="font-body text-sm text-chalk-line/80 max-w-xl mt-4 leading-relaxed">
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
                  className={`w-full text-left p-4 sm:p-5 rounded-sm border transition-all duration-200 ${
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

          {/* Right Column: Feature Deep Dive Card with Radar Visualizer and Spatial 3D Tilt */}
          <div className="lg:col-span-7">
            <SpatialCard className="rounded-sm border border-chalk-line/20 bg-blueprint-ink/80 p-6 md:p-8 shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs uppercase tracking-widest text-brass">
                  {features[activeFeature].label}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40 rounded-sm border border-chalk-line/15 px-2 py-1">
                  CANONICAL SYSTEM ENGINE
                </span>
              </div>

              {/* Dynamic Animated Radar Visualizer */}
              <RadarVisualizer activeFeature={activeFeature} />

              <h3 className="font-heading text-2xl md:text-3xl font-bold uppercase tracking-tight text-chalk-line mb-3">
                {features[activeFeature].title}
              </h3>

              <p className="font-body text-sm text-chalk-line/75 leading-relaxed mb-6">
                {features[activeFeature].description}
              </p>

              {/* Metrics Pills */}
              <div className="flex flex-wrap gap-2.5 border-t border-chalk-line/10 pt-5">
                {features[activeFeature].metrics.map((m) => (
                  <div
                    key={m}
                    className="flex items-center gap-2 rounded-sm bg-blueprint-ink px-3 py-1.5 border border-chalk-line/15 font-mono text-xs text-brass"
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
