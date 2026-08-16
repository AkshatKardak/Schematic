import { useState } from 'react'
import { Link } from 'react-router-dom'
import SpatialCard from '../components/SpatialCard'

const EXAMPLES = [
  {
    id: 'data-pipeline',
    label: '01 // DATA',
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
    label: '02 // LOGISTICS',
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
    label: '03 // HARDWARE',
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
    label: '04 // SAAS',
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
    label: '05 // ROBOTICS',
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
    label: '06 // AI SYSTEM',
    industry: 'Artificial Intelligence',
    name: 'LLM Inference & Guardrail Pipeline',
    description:
      'User prompts pass through safety moderation filters, route to GPU cluster instances, execute token stream generation, and return sanitized outputs.',
    template: 'Linear Pipeline',
    stages: ['User Prompt', 'Moderation Filter', 'GPU Cluster', 'Stream Tokenizer', 'Response'],
    color: '#4CB8C4',
  },
]

export default function Examples() {
  const [expandedId, setExpandedId] = useState<string | null>('data-pipeline')
  const [selectedInd, setSelectedInd] = useState<string>('All')
  const [simulatingId, setSimulatingId] = useState<string | null>(null)

  const industries = ['All', 'Data Engineering', 'E-Commerce Logistics', 'IoT & Telemetry', 'Enterprise Governance', 'Supply Chain', 'Artificial Intelligence']

  const filteredExamples = EXAMPLES.filter(
    (ex) => selectedInd === 'All' || ex.industry === selectedInd
  )

  const toggleSimulate = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setSimulatingId(simulatingId === id ? null : id)
  }

  return (
    <main className="min-h-screen bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink">
      {/* Top Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-chalk-line/10 bg-blueprint-ink/90 backdrop-blur-md">
        <Link to="/" className="font-heading font-bold text-brass text-xl tracking-widest uppercase">
          SCHEMATIC
        </Link>
        <div className="flex items-center gap-8">
          <Link to="/templates" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">
            Topologies
          </Link>
          <Link to="/examples" className="font-mono text-xs text-brass uppercase tracking-widest font-bold">
            Showcase
          </Link>
          <Link to="/pricing" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">
            Pricing
          </Link>
          <Link to="/login" className="font-mono text-xs text-chalk-line/80 hover:text-chalk-line uppercase tracking-widest">
            Sign In
          </Link>
          <Link to="/register" className="rounded bg-brass px-4 py-2 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-colors">
            Get Started →
          </Link>
        </div>
      </nav>

      <div className="pt-32 pb-24 px-6 md:px-12 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-brass mb-3">
            // INTERACTIVE SHOWCASE EXAMPLES
          </p>
          <h1 className="font-heading text-4xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line mb-6 max-w-3xl">
            Real-World Product Flow Explainer Scenes.
          </h1>
          <p className="font-body text-sm text-chalk-line/60 max-w-xl">
            Explore live production flows animated with Schematic 3D topologies. Click any showcase card to inspect stage sequences or trigger flow simulation.
          </p>
        </div>

        {/* Industry Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-12">
          {industries.map((ind) => (
            <button
              key={ind}
              onClick={() => setSelectedInd(ind)}
              className={`px-4 py-1.5 font-mono text-xs uppercase tracking-widest rounded transition-colors ${
                selectedInd === ind
                  ? 'bg-brass text-blueprint-ink font-bold'
                  : 'border border-chalk-line/20 text-chalk-line/60 hover:text-chalk-line'
              }`}
            >
              {ind}
            </button>
          ))}
        </div>

        {/* Examples Grid with AR/VR 3D Spatial Tilt */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredExamples.map((ex) => {
            const isExpanded = expandedId === ex.id
            const isSimulating = simulatingId === ex.id

            return (
              <SpatialCard
                key={ex.id}
                onClick={() => setExpandedId(isExpanded ? null : ex.id)}
                className="rounded border border-chalk-line/15 bg-blueprint-ink/60 overflow-hidden flex flex-col justify-between group hover:border-brass/80"
              >
                <div>
                  {/* Top Color Indicator Line */}
                  <div className="h-1 w-full" style={{ backgroundColor: ex.color }} />

                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-brass">{ex.label}</span>
                      <span className="rounded border border-chalk-line/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-chalk-line/60">
                        {ex.template}
                      </span>
                    </div>

                    <h2 className="font-heading font-bold text-chalk-line text-lg uppercase tracking-tight mb-2 group-hover:text-brass transition-colors">
                      {ex.name}
                    </h2>

                    <p className="font-body text-xs text-chalk-line/60 mb-5 min-h-[3rem]">{ex.description}</p>

                    {/* Stage Breakdown Inspector */}
                    <div className="border-t border-chalk-line/10 pt-4 mb-4">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">
                          Stage Sequence ({ex.stages.length})
                        </span>
                        <button
                          type="button"
                          onClick={(e) => toggleSimulate(e, ex.id)}
                          className="font-mono text-[10px] uppercase tracking-widest text-brass hover:underline"
                        >
                          {isSimulating ? '[Stop Simulation]' : '[Run Flow]'}
                        </button>
                      </div>

                      <div className="flex flex-col gap-2">
                        {ex.stages.map((stage, idx) => (
                          <div
                            key={stage}
                            className={`flex items-center justify-between p-2 rounded border font-mono text-xs transition-[color,background-color,border-color,opacity,transform] ${
                              isSimulating
                                ? 'border-brass bg-brass/10 text-brass animate-pulse'
                                : 'border-chalk-line/10 bg-blueprint-ink/80 text-chalk-line/80'
                            }`}
                          >
                            <span className="text-[10px] opacity-40">0{idx + 1}</span>
                            <span className="font-semibold">{stage}</span>
                            <span className="text-[9px] text-brass">// OK</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex items-center justify-between border-t border-chalk-line/10">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">
                    {ex.industry}
                  </span>
                  <Link
                    to={`/register?example=${ex.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-mono text-xs font-bold text-brass uppercase hover:text-polished-brass transition-colors"
                  >
                    Build Similar →
                  </Link>
                </div>
              </SpatialCard>
            )
          })}
        </div>

        {/* CTA Section */}
        <div className="mt-20 rounded border border-chalk-line/20 p-10 flex flex-col md:flex-row items-center justify-between gap-8 bg-blueprint-ink/40 backdrop-blur-md">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-brass mb-2">// START STORYTELLING</p>
            <h2 className="font-heading text-2xl font-bold uppercase tracking-tight text-chalk-line">
              Animate your own product flow in minutes.
            </h2>
            <p className="font-body text-xs text-chalk-line/60 mt-1">
              No 3D modeling skills required. Define stage titles and text — Schematic handles camera motion.
            </p>
          </div>
          <Link
            to="/register"
            className="rounded bg-brass px-8 py-3.5 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-colors whitespace-nowrap"
          >
            Create Your Schematic →
          </Link>
        </div>
      </div>
    </main>
  )
}
