import { useState } from 'react'
import { Link } from 'react-router-dom'
import SpatialCard from './SpatialCard'

const TOPOLOGIES = [
  {
    id: 'linear_pipeline',
    label: 'LINEAR PIPELINE',
    name: 'Sequential Data Pipeline',
    tagline: 'Linear stage progression — payload enters, transforms, surfaces value downstream.',
    category: 'Data & Logistics',
    nodeCount: 4,
    useCases: ['Kafka / ETL Ingestion', 'Order Fulfillment', 'CI/CD Deployment'],
    nodes: [{ x: 60, y: 120 }, { x: 200, y: 120 }, { x: 340, y: 120 }, { x: 480, y: 120 }],
    edges: [[0, 1], [1, 2], [2, 3]] as [number, number][],
    color: '#4CB8C4',
  },
  {
    id: 'hub_spoke',
    label: 'HUB & SPOKE',
    name: 'Hub & Spoke Network',
    tagline: 'Central orchestration hub radiating communication outward to worker nodes.',
    category: 'Architecture',
    nodeCount: 7,
    useCases: ['API Gateway Fanout', 'IoT Broker Networks', 'Microservice Routing'],
    nodes: [
      { x: 270, y: 120 },
      { x: 100, y: 40 }, { x: 440, y: 40 },
      { x: 60, y: 140 }, { x: 480, y: 140 },
      { x: 180, y: 200 }, { x: 360, y: 200 },
    ],
    edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]] as [number, number][],
    color: '#A67C3D',
  },
  {
    id: 'warehouse_grid',
    label: 'SPATIAL GRID',
    name: 'Warehouse Spatial Grid',
    tagline: 'Physical spatial movement across a mapped floor layout — zone to zone.',
    category: 'Logistics',
    nodeCount: 9,
    useCases: ['Warehouse Picking', 'Robotic Fulfillment', 'Factory Floor Flow'],
    nodes: [
      { x: 80, y: 50 }, { x: 270, y: 50 }, { x: 460, y: 50 },
      { x: 80, y: 120 }, { x: 270, y: 120 }, { x: 460, y: 120 },
      { x: 80, y: 190 }, { x: 270, y: 190 }, { x: 460, y: 190 },
    ],
    edges: [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]] as [number, number][],
    color: '#6E8B5C',
  },
  {
    id: 'branching',
    label: 'BRANCHING FLOW',
    name: 'Branching Decision Tree',
    tagline: 'Conditional logic splits the execution path based on evaluation criteria.',
    category: 'Logic Flow',
    nodeCount: 7,
    useCases: ['Approval Pipelines', 'Risk Evaluation', 'Dynamic Routing'],
    nodes: [
      { x: 270, y: 35 },
      { x: 150, y: 110 }, { x: 390, y: 110 },
      { x: 80, y: 185 }, { x: 220, y: 185 }, { x: 320, y: 185 }, { x: 460, y: 185 },
    ],
    edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]] as [number, number][],
    color: '#C9D6E3',
  },
  {
    id: 'event_driven_mesh',
    label: 'EVENT MESH',
    name: 'Event-Driven Pub/Sub Mesh',
    tagline: 'Decoupled publishers, distributed brokers, topic partitions, and consumer workers with dead-letter queue.',
    category: 'Architecture',
    nodeCount: 6,
    useCases: ['Kafka / RabbitMQ', 'Financial Event Stream', 'Real-Time Telemetry'],
    nodes: [
      { x: 80, y: 60 }, { x: 80, y: 160 },
      { x: 260, y: 110 },
      { x: 440, y: 60 }, { x: 440, y: 160 },
      { x: 260, y: 200 },
    ],
    edges: [[0, 2], [1, 2], [2, 3], [2, 4], [2, 5]] as [number, number][],
    color: '#4CB8C4',
  },
  {
    id: 'cqrs_event_sourcing',
    label: 'CQRS & SOURCING',
    name: 'CQRS & Event Sourcing',
    tagline: 'Separates write commands from read queries using an immutable event journal and projection sync.',
    category: 'Architecture',
    nodeCount: 6,
    useCases: ['Banking Ledgers', 'E-Commerce State Machines', 'Audit Systems'],
    nodes: [
      { x: 90, y: 60 }, { x: 260, y: 60 }, { x: 430, y: 60 },
      { x: 430, y: 170 }, { x: 260, y: 170 }, { x: 90, y: 170 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] as [number, number][],
    color: '#A67C3D',
  },
  {
    id: 'microservices_dag',
    label: 'SERVICE DAG',
    name: 'Microservices Directed Graph',
    tagline: 'Multi-tier microservice architecture with API ingress, service mesh communication, and database clusters.',
    category: 'Architecture',
    nodeCount: 6,
    useCases: ['Cloud Microservices', 'Kubernetes Mesh', 'Enterprise Gateways'],
    nodes: [
      { x: 70, y: 115 },
      { x: 200, y: 60 }, { x: 200, y: 170 },
      { x: 340, y: 60 }, { x: 340, y: 170 },
      { x: 470, y: 115 },
    ],
    edges: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]] as [number, number][],
    color: '#6E8B5C',
  },
  {
    id: 'serverless_edge',
    label: 'SERVERLESS EDGE',
    name: 'Global Edge & Serverless KV',
    tagline: 'Worldwide CDN Anycast edge nodes routing to low-latency serverless workers and origin failover.',
    category: 'Data & Logistics',
    nodeCount: 6,
    useCases: ['Edge Compute', 'Global Content Delivery', 'Serverless APIs'],
    nodes: [
      { x: 60, y: 115 },
      { x: 190, y: 40 }, { x: 190, y: 115 }, { x: 190, y: 190 },
      { x: 350, y: 115 },
      { x: 480, y: 115 },
    ],
    edges: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5]] as [number, number][],
    color: '#D9415D',
  },
]

function SVGTopology({ nodes, edges, active, color }: { nodes: { x: number; y: number }[]; edges: [number, number][]; active: boolean; color: string }) {
  return (
    <svg viewBox="0 0 540 240" className="w-full h-full overflow-visible">
      <defs>
        <pattern id="tp-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#C9D6E3" strokeWidth="0.3" opacity="0.12" />
        </pattern>
      </defs>
      <rect width="540" height="240" fill="url(#tp-grid)" />

      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a].x}
          y1={nodes[a].y}
          x2={nodes[b].x}
          y2={nodes[b].y}
          stroke={active ? '#A67C3D' : color}
          strokeWidth={active ? '2.5' : '1.2'}
          opacity={active ? 0.9 : 0.4}
          className="transition-[color,background-color,border-color,opacity,transform] duration-300"
        />
      ))}

      {nodes.map((n, i) => (
        <g key={i} className="transition-transform duration-300">
          <circle
            cx={n.x}
            cy={n.y}
            r={active ? '13' : '9'}
            fill="#0E2238"
            stroke={active ? '#A67C3D' : color}
            strokeWidth="2"
            className="transition-[color,background-color,border-color,opacity,transform] duration-300"
          />
          {active && (
            <circle
              cx={n.x}
              cy={n.y}
              r="5"
              fill="#A67C3D"
              className="animate-ping opacity-80"
            />
          )}
        </g>
      ))}
    </svg>
  )
}

export default function TemplatesSection() {
  const [activeIdx, setActiveIdx] = useState<number | null>(0)
  const [selectedCat, setSelectedCat] = useState<string>('All')

  const categories = ['All', 'Data & Logistics', 'Architecture', 'Logistics', 'Logic Flow']

  const filtered = TOPOLOGIES.filter(
    (t) => selectedCat === 'All' || t.category === selectedCat
  )

  return (
    <section id="templates" className="relative z-20 py-28 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/10 text-blueprint-paper">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12 border-b border-chalk-line/10 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-signal-cyan animate-pulse" />
              <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
                PARAMETRIC 3D SCENE TOPOLOGIES
              </span>
            </div>
            <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
              Choose Your Flow Topology.
            </h2>
            <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-3 leading-relaxed">
              Every template is a pre-calculated 3D spatial curve. Define your stage steps and titles — Schematic handles camera interpolation and vector node placement.
            </p>
          </div>

          <Link
            to="/templates"
            className="font-mono text-xs uppercase tracking-widest text-brass border border-brass/30 bg-brass/10 rounded px-4 py-2 hover:bg-brass hover:text-blueprint-ink font-bold transition-[color,background-color,border-color,opacity,transform]"
          >
            Explore All Topologies →
          </Link>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2.5 mb-12">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              className={`px-5 py-2 font-mono text-xs uppercase tracking-widest rounded transition-[color,background-color,border-color,opacity,transform] transform active:scale-95 ${
                selectedCat === cat
                  ? 'bg-brass text-blueprint-ink font-bold shadow-lg'
                  : 'border border-chalk-line/20 bg-blueprint-ink/40 text-chalk-line/70 hover:border-chalk-line/50 hover:text-chalk-line'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Templates Grid with Spatial 3D Tilt Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filtered.map((t, i) => (
            <SpatialCard
              key={t.id}
              className="rounded border border-chalk-line/20 bg-blueprint-ink/80 overflow-hidden group hover:border-brass/80 shadow-2xl transition-[color,background-color,border-color,opacity,transform]"
              onMouseEnter={() => setActiveIdx(i)}
            >
              {/* Header Badge Bar */}
              <div className="flex items-center justify-between px-6 py-3 border-b border-chalk-line/10 bg-blueprint-ink/90">
                <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">
                  {t.label}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-widest text-signal-cyan rounded border border-signal-cyan/20 bg-signal-cyan/5 px-2 py-0.5 font-semibold">
                  NODES: {t.nodeCount}
                </span>
              </div>

              {/* SVG Graphic Container */}
              <div className="relative bg-blueprint-ink/95 h-56 p-4 border-b border-chalk-line/10 overflow-hidden">
                <SVGTopology nodes={t.nodes} edges={t.edges} active={activeIdx === i} color={t.color} />
              </div>

              {/* Card Text Content */}
              <div className="p-8">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-heading font-bold text-chalk-line text-xl uppercase tracking-tight group-hover:text-brass transition-colors">
                    {t.name}
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40 rounded border border-chalk-line/15 px-2 py-0.5">
                    {t.category}
                  </span>
                </div>

                <p className="font-body text-xs text-chalk-line/70 mb-6 leading-relaxed">{t.tagline}</p>

                <div className="mb-6 flex flex-wrap gap-2">
                  {t.useCases.map((uc) => (
                    <span
                      key={uc}
                      className="rounded bg-blueprint-ink px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brass border border-brass/25"
                    >
                      {uc}
                    </span>
                  ))}
                </div>

                <Link
                  to={`/register?template=${t.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 rounded bg-brass py-3 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-[color,background-color,border-color,opacity,transform] transform active:scale-[0.99] shadow-lg"
                >
                  Instantiate Template →
                </Link>
              </div>
            </SpatialCard>
          ))}
        </div>
      </div>
    </section>
  )
}
