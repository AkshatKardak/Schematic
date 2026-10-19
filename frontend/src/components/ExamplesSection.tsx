import { useState } from 'react'
import { Link } from 'react-router-dom'
import SpatialCard from './SpatialCard'

interface ExampleItem {
  id: string
  label: string
  industry: string
  name: string
  description: string
  template: 'Linear Pipeline' | 'Hub & Spoke' | 'Branching Flow' | 'Warehouse Grid'
  stages: string[]
  color: string
}

const EXAMPLES: ExampleItem[] = [
  {
    id: 'data-pipeline',
    label: 'DATA PIPELINE',
    industry: 'Data Engineering',
    name: 'Real-Time Streaming ETL Pipeline',
    description:
      'High-velocity JSON events arrive from Kafka topics, pass through Flink windowing transforms, land in Snowflake, and render live on Grafana dashboards.',
    template: 'Linear Pipeline',
    stages: ['Kafka Ingestion', 'Flink Transform', 'Snowflake Storage', 'Grafana Surface'],
    color: '#4CB8C4',
  },
  {
    id: 'order-fulfillment',
    label: 'LOGISTICS FLOW',
    industry: 'E-Commerce Logistics',
    name: 'Automated Order Fulfillment Flow',
    description:
      'From purchase click to doorstep delivery: order validation, warehouse picking, packing verification, shipping dispatch, and last-mile tracking.',
    template: 'Linear Pipeline',
    stages: ['Order Placed', 'Zone Picking', 'QC Packing', 'Carrier Dispatch', 'Delivered'],
    color: '#A67C3D',
  },
  {
    id: 'iot-gateway',
    label: 'HARDWARE MESH',
    industry: 'IoT & Telemetry',
    name: 'IoT Industrial Mesh Gateway',
    description:
      'An ESP32 sensor fleet broadcasts telemetry to an MQTT broker, fanning out to real-time dashboards, alerting systems, and time-series databases.',
    template: 'Hub & Spoke',
    stages: ['ESP32 Nodes', 'MQTT Broker', 'Live Dashboard', 'PagerAlerts', 'InfluxDB'],
    color: '#6E8B5C',
  },
  {
    id: 'approval-pipeline',
    label: 'SAAS PIPELINE',
    industry: 'Enterprise Governance',
    name: 'Multi-Stage Document Approval Tree',
    description:
      'Submitted enterprise contracts route to Legal or Finance depending on contract value, with conditional thresholds before final execution.',
    template: 'Branching Flow',
    stages: ['Draft Submission', 'Threshold Routing', 'Legal Compliance', 'Finance Sign-off', 'Execution'],
    color: '#C9D6E3',
  },
  {
    id: 'warehouse-pick',
    label: 'ROBOTICS GRID',
    industry: 'Supply Chain',
    name: 'Robotic Pick-Path Spatial Grid',
    description:
      'Autonomous AGVs navigate warehouse grid zones A → B → C → dispatch bay. Rendered on a 3D floor plan for investor and stakeholder walkthroughs.',
    template: 'Warehouse Grid',
    stages: ['Zone A Access', 'Zone B Pickup', 'Zone C Audit', 'Bay Transfer', 'Dispatch'],
    color: '#C99A52',
  },
  {
    id: 'ml-inference',
    label: 'AI SYSTEM',
    industry: 'Artificial Intelligence',
    name: 'LLM Inference & Guardrail Pipeline',
    description:
      'User prompts pass through safety moderation filters, route to GPU cluster instances, execute token stream generation, and return sanitized outputs.',
    template: 'Linear Pipeline',
    stages: ['User Prompt', 'Moderation Filter', 'GPU Cluster', 'Stream Tokenizer', 'Response'],
    color: '#4CB8C4',
  },
]

function ExampleMiniDiagram({
  template,
  color,
  isSimulating,
}: {
  template: ExampleItem['template']
  color: string
  isSimulating: boolean
}) {
  if (template === 'Hub & Spoke') {
    return (
      <svg viewBox="0 0 280 80" className="w-full h-16 select-none" fill="none" role="img" aria-label="Hub and Spoke Topology Diagram">
        {/* Radial spokes */}
        <line x1="140" y1="40" x2="40" y2="40" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 2' : 'none'} className={isSimulating ? 'animate-pulse' : ''} />
        <line x1="140" y1="40" x2="70" y2="18" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 2' : 'none'} />
        <line x1="140" y1="40" x2="210" y2="18" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 2' : 'none'} />
        <line x1="140" y1="40" x2="240" y2="40" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 2' : 'none'} className={isSimulating ? 'animate-pulse' : ''} />
        <line x1="140" y1="40" x2="140" y2="68" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 2' : 'none'} />
        {/* Center Hub */}
        <circle cx="140" cy="40" r="10" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="140" cy="40" r="4" fill={color} />
        {/* Outer Spokes */}
        <circle cx="40" cy="40" r="6" fill="#0E2238" stroke={color} strokeWidth="1.5" />
        <circle cx="70" cy="18" r="6" fill="#0E2238" stroke={color} strokeWidth="1.5" />
        <circle cx="210" cy="18" r="6" fill="#0E2238" stroke={color} strokeWidth="1.5" />
        <circle cx="240" cy="40" r="6" fill="#0E2238" stroke={color} strokeWidth="1.5" />
        <circle cx="140" cy="68" r="6" fill="#0E2238" stroke={color} strokeWidth="1.5" />
      </svg>
    )
  }

  if (template === 'Branching Flow') {
    return (
      <svg viewBox="0 0 280 80" className="w-full h-16 select-none" fill="none" role="img" aria-label="Branching Flow Diagram">
        <path d="M 30 40 L 90 40 L 150 20 L 210 20 L 250 40" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 2' : 'none'} />
        <path d="M 90 40 L 150 60 L 210 60 L 250 40" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 2' : 'none'} />
        <circle cx="30" cy="40" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="90" cy="40" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="150" cy="20" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="150" cy="60" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="210" cy="20" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="210" cy="60" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="250" cy="40" r="8" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="250" cy="40" r="3.5" fill={color} />
      </svg>
    )
  }

  if (template === 'Warehouse Grid') {
    return (
      <svg viewBox="0 0 280 80" className="w-full h-16 select-none" fill="none" role="img" aria-label="Warehouse Grid Diagram">
        <path d="M 30 20 L 110 20 L 110 60 L 190 60 L 190 20 L 250 20" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 3' : 'none'} />
        <circle cx="30" cy="20" r="6" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="110" cy="20" r="6" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="110" cy="60" r="6" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="190" cy="60" r="6" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="190" cy="20" r="6" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="250" cy="20" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
        <circle cx="250" cy="20" r="3" fill={color} />
      </svg>
    )
  }

  // Linear Pipeline (default)
  return (
    <svg viewBox="0 0 280 80" className="w-full h-16 select-none" fill="none" role="img" aria-label="Linear Pipeline Diagram">
      <path d="M 25 40 L 95 40 L 165 40 L 245 40" stroke={color} strokeWidth="1.5" strokeDasharray={isSimulating ? '4 2' : 'none'} className={isSimulating ? 'animate-pulse' : ''} />
      <circle cx="25" cy="40" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
      <circle cx="95" cy="40" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
      <circle cx="165" cy="40" r="7" fill="#0E2238" stroke={color} strokeWidth="2" />
      <circle cx="245" cy="40" r="8" fill="#0E2238" stroke={color} strokeWidth="2" />
      <circle cx="245" cy="40" r="3.5" fill={color} />
    </svg>
  )
}

export default function ExamplesSection() {
  const [selectedInd, setSelectedInd] = useState<string>('All')
  const [simulatingId, setSimulatingId] = useState<string | null>(null)

  const industries = [
    'All',
    'Data Engineering',
    'E-Commerce Logistics',
    'IoT & Telemetry',
    'Enterprise Governance',
    'Supply Chain',
    'Artificial Intelligence',
  ]

  const filtered = EXAMPLES.filter(
    (ex) => selectedInd === 'All' || ex.industry === selectedInd
  )

  const toggleSimulate = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setSimulatingId(simulatingId === id ? null : id)
  }

  return (
    <section
      id="examples"
      aria-label="Interactive Architecture Showcase Examples"
      className="relative z-20 py-28 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/15 text-blueprint-paper"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header with clean section grammar without numbering */}
        <div className="mb-12">
          <div className="flex items-center gap-6 mb-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
              SHOWCASE EXAMPLES
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
          </div>
          <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
            Real-World Product Flow Explainer Scenes.
          </h2>
          <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-3 leading-relaxed">
            Explore live production flows animated with Schematic 3D topologies. Click any showcase card to inspect stage sequences or trigger flow simulation.
          </p>
        </div>

        {/* Industry Filters */}
        <div className="flex flex-wrap gap-2 mb-12">
          {industries.map((ind) => (
            <button
              key={ind}
              type="button"
              onClick={() => setSelectedInd(ind)}
              className={`px-4 py-1.5 font-mono text-xs uppercase tracking-widest rounded-sm transition-colors cursor-pointer ${
                selectedInd === ind
                  ? 'bg-brass text-blueprint-ink font-bold'
                  : 'border border-chalk-line/20 text-chalk-line/60 hover:text-chalk-line hover:border-chalk-line/40'
              }`}
            >
              {ind}
            </button>
          ))}
        </div>

        {/* Examples Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((ex) => {
            const isSimulating = simulatingId === ex.id

            return (
              <SpatialCard
                key={ex.id}
                className="rounded-sm border border-chalk-line/15 bg-blueprint-ink/80 overflow-hidden flex flex-col justify-between group hover:border-brass/80 transition-all duration-200"
              >
                <div>
                  <div className="h-1 w-full" style={{ backgroundColor: ex.color }} />

                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">{ex.label}</span>
                      <span className="rounded-sm border border-chalk-line/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-chalk-line/60">
                        {ex.template}
                      </span>
                    </div>

                    <h3 className="font-heading font-bold text-chalk-line text-lg uppercase tracking-tight mb-2 group-hover:text-brass transition-colors">
                      {ex.name}
                    </h3>

                    <p className="font-body text-xs text-chalk-line/60 mb-4 min-h-[3rem] leading-relaxed">{ex.description}</p>

                    {/* Mini Visual Architecture Conduit Preview */}
                    <div className="rounded-sm border border-chalk-line/10 bg-[#06101B] p-2 mb-4 flex items-center justify-center overflow-hidden">
                      <ExampleMiniDiagram template={ex.template} color={ex.color} isSimulating={isSimulating} />
                    </div>

                    {/* Stage Breakdown Inspector */}
                    <div className="border-t border-chalk-line/10 pt-4 mb-2">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">
                          Stage Sequence ({ex.stages.length})
                        </span>
                        <button
                          type="button"
                          onClick={(e) => toggleSimulate(e, ex.id)}
                          className={`font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-sm border cursor-pointer transition-colors ${
                            isSimulating
                              ? 'border-brass bg-brass text-blueprint-ink font-bold'
                              : 'border-brass/30 text-brass hover:border-brass'
                          }`}
                        >
                          {isSimulating ? 'Stop Flow ■' : 'Simulate Flow ▶'}
                        </button>
                      </div>

                      <div className="flex flex-col gap-2">
                        {ex.stages.map((stage, idx) => (
                          <div
                            key={stage}
                            className={`flex items-center justify-between p-2 rounded-sm border font-mono text-xs transition-all ${
                              isSimulating
                                ? 'border-brass bg-brass/10 text-brass animate-pulse'
                                : 'border-chalk-line/10 bg-blueprint-ink/80 text-chalk-line/80'
                            }`}
                          >
                            <span className="text-[10px] opacity-40">0{idx + 1}</span>
                            <span className="font-semibold">{stage}</span>
                            <span className={`text-[9px] font-bold ${isSimulating ? 'text-brass' : 'text-signal-cyan'}`}>
                              {isSimulating ? 'STREAMING' : 'READY'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 flex items-center justify-between border-t border-chalk-line/10">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">
                    {ex.industry}
                  </span>
                  <Link
                    to={`/register?example=${ex.id}`}
                    className="font-mono text-xs font-bold text-brass uppercase hover:text-polished-brass transition-colors"
                  >
                    Build Similar →
                  </Link>
                </div>
              </SpatialCard>
            )
          })}
        </div>
      </div>
    </section>
  )
}
