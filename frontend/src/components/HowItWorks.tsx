import { useState } from 'react'
import SpatialCard from './SpatialCard'

interface Stage {
  num: string
  label: string
  title: string
  body: string
  detail: string
  badge: string
  color: string
}

const STAGES: Stage[] = [
  {
    num: '01',
    label: 'DESCRIBE',
    title: 'Write Plain Language Requirements',
    body: 'Write your system as plain language stages, or import Markdown, OpenAPI, and Docker Compose files. No complex 3D modeling skills required.',
    detail: 'Just write: "User sends request → API Gateway validates JWT → Stock Service queries DB → Alert Sentry triggers on threshold".',
    badge: 'DOCS-AS-CODE AST',
    color: '#4CB8C4',
  },
  {
    num: '02',
    label: 'GENERATE',
    title: 'Automated 3D Topology Assembly',
    body: 'The engine maps stages, actors, and databases onto a deterministic 3D Catmull-Rom vector topology automatically.',
    detail: 'Choose from 8 architectural topologies — linear pipeline, hub-spoke, warehouse grid, or branching decision tree. Splines assemble in real time.',
    badge: 'CATMULL-ROM SPLINE',
    color: '#A67C3D',
  },
  {
    num: '03',
    label: 'SIMULATE',
    title: 'Live Anomaly & SPOF Resilience',
    body: 'Run simulated traffic bursts and service outages across the living graph. Schematic isolates failure bottlenecks and recommends self-healing queues.',
    detail: 'Identify single points of failure (SPOF), circular dependencies, and unauthenticated public endpoints before shipping to production.',
    badge: 'HEALTH RADAR & HEALING',
    color: '#D9415D',
  },
  {
    num: '04',
    label: 'PUBLISH',
    title: '1-Click Embed & Spatial Presentation',
    body: 'Publish a self-contained 3D explainer link or embed an interactive iframe into Notion, Confluence, GitHub, or documentation portals.',
    detail: 'Audience scrolls through the system with camera flight and live telemetry. Measure engagement with stage drop-off analytics.',
    badge: '1-CLICK EMBED & VR',
    color: '#6E8B5C',
  },
]

function StageDiagram({ index, color }: { index: number; color: string }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-auto" fill="none">
        <rect x="10" y="15" width="300" height="110" rx="6" fill="#060E18" stroke="#1A4A6E" strokeWidth="1" strokeDasharray="3 3" />
        <text x="24" y="42" fill="#A67C3D" fontSize="10" fontFamily="monospace" fontWeight="bold">REQUIREMENT PROMPT &gt;</text>
        <rect x="24" y="55" width="272" height="14" rx="2" fill="#4CB8C4" fillOpacity="0.15" />
        <text x="32" y="66" fill="#C9D6E3" fontSize="9" fontFamily="monospace">Ingress Gateway -&gt; Stock Svc -&gt; DB</text>
        <rect x="24" y="78" width="180" height="12" rx="2" fill="#A67C3D" fillOpacity="0.1" />
        <text x="32" y="87" fill="#A67C3D" fontSize="8" fontFamily="monospace">AST Extracted: 4 Nodes, 3 Conduits</text>
        <circle cx="280" cy="100" r="4" fill="#4CB8C4" className="animate-ping" />
      </svg>
    )
  }

  if (index === 1) {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-auto" fill="none">
        <path d="M 30 70 Q 110 20 180 70 T 290 70" stroke="#1A4A6E" strokeWidth="1.5" />
        <path d="M 30 70 Q 110 20 180 70 T 290 70" stroke="#A67C3D" strokeWidth="2" strokeDasharray="6 6" />
        <circle cx="30" cy="70" r="10" fill="#060E18" stroke="#4CB8C4" strokeWidth="2" />
        <circle cx="110" cy="45" r="12" fill="#060E18" stroke="#A67C3D" strokeWidth="2" />
        <circle cx="180" cy="70" r="14" fill="#060E18" stroke="#4CB8C4" strokeWidth="2.5" />
        <circle cx="290" cy="70" r="10" fill="#060E18" stroke="#6E8B5C" strokeWidth="2" />
        <circle cx="110" cy="45" r="4" fill="#A67C3D" className="animate-pulse" />
      </svg>
    )
  }

  if (index === 2) {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-auto" fill="none">
        <line x1="40" y1="70" x2="140" y2="70" stroke="#4CB8C4" strokeWidth="2" />
        <line x1="140" y1="70" x2="230" y2="35" stroke="#D9415D" strokeWidth="2.5" strokeDasharray="4 4" />
        <line x1="140" y1="70" x2="230" y2="105" stroke="#6E8B5C" strokeWidth="2" />
        <circle cx="40" cy="70" r="10" fill="#060E18" stroke="#4CB8C4" strokeWidth="2" />
        <circle cx="140" cy="70" r="14" fill="#060E18" stroke="#4CB8C4" strokeWidth="2.5" />
        <circle cx="230" cy="35" r="12" fill="#060E18" stroke="#D9415D" strokeWidth="2.5" />
        <circle cx="230" cy="105" r="12" fill="#060E18" stroke="#6E8B5C" strokeWidth="2" />
        <text x="230" y="20" fill="#D9415D" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">SPOF ALERT</text>
        <text x="230" y="125" fill="#6E8B5C" fontSize="8" fontFamily="monospace" textAnchor="middle">RETRY QUEUE</text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 320 140" className="w-full h-auto" fill="none">
      <rect x="20" y="20" width="280" height="100" rx="6" fill="#060E18" stroke="#6E8B5C" strokeWidth="1.5" />
      <circle cx="36" cy="35" r="3" fill="#D9415D" />
      <circle cx="46" cy="35" r="3" fill="#A67C3D" />
      <circle cx="56" cy="35" r="3" fill="#6E8B5C" />
      <text x="75" y="38" fill="#C9D6E3" fontSize="8" fontFamily="monospace">https://schematic.live/embed/scene-v2</text>
      <path d="M 40 80 L 100 60 L 160 85 L 220 55 L 275 80" stroke="#4CB8C4" strokeWidth="2" />
      <circle cx="160" cy="85" r="6" fill="#6E8B5C" />
      <text x="160" y="105" fill="#6E8B5C" fontSize="8" fontFamily="monospace" textAnchor="middle">1080P 60FPS EMBED READY</text>
    </svg>
  )
}

export default function HowItWorks() {
  const [activeTab, setActiveTab] = useState(0)

  return (
    <section
      id="how-it-works"
      className="relative z-20 py-28 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/10 text-blueprint-paper"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="mb-16">
          <div className="flex items-center gap-2 mb-3">
            <span className="h-2 w-2 rounded-full bg-brass animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
              PROCESS &amp; WORKFLOW
            </span>
          </div>
          <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
            How Schematic Works.
          </h2>
          <p className="font-body text-sm text-chalk-line/60 max-w-2xl mt-4 leading-relaxed">
            From raw requirement text to interactive, spatial 3D explainers in four deterministic stages. No video rendering or manual keyframing required.
          </p>
        </div>

        {/* 4-Stage Grid Matrix with Spatial Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STAGES.map((stage, idx) => {
            const isSelected = activeTab === idx

            return (
              <SpatialCard
                key={stage.num}
                className={`rounded-lg border p-6 flex flex-col justify-between transition-all duration-300 relative bg-blueprint-ink/80 cursor-pointer ${
                  isSelected
                    ? 'border-brass bg-brass/5 shadow-2xl ring-1 ring-brass/40'
                    : 'border-chalk-line/15 hover:border-chalk-line/40'
                }`}
                onMouseEnter={() => setActiveTab(idx)}
                onClick={() => setActiveTab(idx)}
              >
                <div>
                  {/* Top Number & Badge Bar */}
                  <div className="flex items-center justify-between border-b border-chalk-line/10 pb-3 mb-4">
                    <span
                      className="font-mono font-bold text-2xl"
                      style={{ color: stage.color }}
                    >
                      {stage.num}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-widest text-chalk-line/60 rounded border border-chalk-line/15 px-2 py-0.5">
                      {stage.badge}
                    </span>
                  </div>

                  {/* Stage Diagram Graphic */}
                  <div className="rounded border border-chalk-line/10 bg-blueprint-ink/90 p-2 mb-4">
                    <StageDiagram index={idx} color={stage.color} />
                  </div>

                  {/* Stage Title */}
                  <h3 className="font-heading font-bold text-chalk-line text-lg uppercase tracking-tight mb-2">
                    {stage.title}
                  </h3>

                  {/* Stage Description */}
                  <p className="font-body text-xs text-chalk-line/75 leading-relaxed mb-4">
                    {stage.body}
                  </p>
                </div>

                {/* Technical Detail Box */}
                <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2.5 font-mono text-[11px] text-chalk-line/70 leading-relaxed">
                  <span className="text-brass font-bold block mb-1">Workflow Logic:</span>
                  {stage.detail}
                </div>
              </SpatialCard>
            )
          })}
        </div>
      </div>
    </section>
  )
}
