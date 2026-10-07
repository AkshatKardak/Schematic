import { useState } from 'react'
import { Link } from 'react-router-dom'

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
    tagline: 'Decoupled publishers, distributed brokers, topic partitions, and consumer workers.',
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
    tagline: 'Separates write commands from read queries using an immutable event journal.',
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
]

function SVGTopology({
  nodes,
  edges,
  active,
  color,
}: {
  nodes: { x: number; y: number }[]
  edges: [number, number][]
  active: boolean
  color: string
}) {
  return (
    <svg viewBox="0 0 540 240" className="w-full h-full" fill="none" role="img" aria-label="Topology preview">
      {/* Blueprint Grid Lines */}
      <defs>
        <pattern id="grid-dots" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#C9D6E3" fillOpacity="0.08" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid-dots)" />

      {/* Wireframe Connecting Edges */}
      {edges.map(([fromIdx, toIdx], index) => {
        const from = nodes[fromIdx]
        const to = nodes[toIdx]
        if (!from || !to) return null
        return (
          <line
            key={index}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={active ? color : '#30465C'}
            strokeWidth={active ? '2' : '1.5'}
            strokeDasharray={active ? 'none' : '4 4'}
            strokeOpacity={active ? '0.9' : '0.4'}
            className="transition-colors duration-200"
          />
        )
      })}

      {/* Nodes */}
      {nodes.map((node, index) => (
        <g key={index} transform={`translate(${node.x}, ${node.y})`}>
          <circle
            r={active ? '12' : '9'}
            fill="#0E2238"
            stroke={active ? color : '#C9D6E3'}
            strokeWidth="2"
            strokeOpacity={active ? '1' : '0.6'}
            className="transition-all duration-200"
          />
          <circle
            r="4"
            fill={active ? color : '#A67C3D'}
            className="transition-colors duration-200"
          />
        </g>
      ))}
    </svg>
  )
}

export default function TemplatesSection() {
  const [displayedIdx, setDisplayedIdx] = useState(0)
  const [fadeOpacity, setFadeOpacity] = useState(1)

  // Camera-cut fade-out (150ms) -> swap -> fade-in (150ms)
  const handleSelect = (idx: number) => {
    if (idx === displayedIdx) return
    setFadeOpacity(0)
    setTimeout(() => {
      setDisplayedIdx(idx)
      setFadeOpacity(1)
    }, 150)
  }

  const current = TOPOLOGIES[displayedIdx]

  return (
    <section id="templates" className="relative z-20 py-24 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/20 text-blueprint-paper">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-12 border-b border-chalk-line/10 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-signal-cyan" />
              <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
                PARAMETRIC 3D SCENE TOPOLOGIES
              </span>
            </div>
            <h2 className="font-display font-bold text-2xl md:text-4xl uppercase tracking-tight text-chalk-line">
              Choose Your Flow Topology.
            </h2>
            <p className="font-display text-xs md:text-sm text-chalk-line/70 mt-1 max-w-xl">
              Every template is a pre-calculated 3D spatial curve. Define your stages and Schematic positions nodes in 3D space.
            </p>
          </div>

          <Link
            to="/templates"
            className="font-mono text-xs uppercase tracking-widest text-brass border border-brass/40 rounded-sm px-4 py-2 hover:bg-brass hover:text-blueprint-ink font-bold transition-colors"
          >
            Explore All Topologies →
          </Link>
        </div>

        {/* Template Gallery: Camera-Cut Viewport */}
        <div className="rounded-sm border border-chalk-line/25 bg-blueprint-ink overflow-hidden p-6 md:p-8">
          <div
            id={`panel-${current.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${current.id}`}
            className="transition-opacity duration-150 ease-out"
            style={{ opacity: fadeOpacity }}
          >
            <div className="flex items-center justify-between border-b border-chalk-line/10 pb-3 mb-4">
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
                  {current.label}
                </span>
                <h3 className="font-display font-bold text-lg md:text-2xl uppercase tracking-tight text-chalk-line mt-0.5">
                  {current.name}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/60 border border-chalk-line/20 px-2.5 py-0.5 rounded-sm">
                  {current.category}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-signal-cyan border border-signal-cyan/30 px-2.5 py-0.5 rounded-sm">
                  {current.nodeCount} NODES
                </span>
              </div>
            </div>

            {/* SVG Visual Stage */}
            <div className="h-64 sm:h-72 border border-chalk-line/15 rounded-sm bg-blueprint-ink/90 p-4 mb-6">
              <SVGTopology nodes={current.nodes} edges={current.edges} active={true} color={current.color} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div className="md:col-span-2">
                <p className="font-display text-xs sm:text-sm text-chalk-line/80 leading-relaxed mb-4">
                  {current.tagline}
                </p>
                <div className="flex flex-wrap gap-2">
                  {current.useCases.map((uc) => (
                    <span
                      key={uc}
                      className="rounded-sm bg-blueprint-ink px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brass border border-brass/30"
                    >
                      {uc}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <Link
                  to={`/register?template=${current.id}`}
                  className="w-full btn-brass justify-center text-xs py-3"
                >
                  Instantiate Topology →
                </Link>
              </div>
            </div>
          </div>

          {/* Dot Nav with role=tablist */}
          <div
            role="tablist"
            aria-label="Topology Gallery Templates"
            className="flex items-center justify-center gap-3 mt-8 pt-4 border-t border-chalk-line/10"
          >
            {TOPOLOGIES.map((t, idx) => (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-controls={`panel-${t.id}`}
                aria-selected={idx === displayedIdx}
                aria-label={`Select ${t.name} topology`}
                onClick={() => handleSelect(idx)}
                className={`h-2.5 rounded-full transition-all duration-150 ${
                  idx === displayedIdx
                    ? 'w-8 bg-brass'
                    : 'w-2.5 bg-chalk-line/30 hover:bg-chalk-line/60'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
