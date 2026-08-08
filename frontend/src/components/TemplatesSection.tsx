import { useState } from 'react'
import { Link } from 'react-router-dom'
import SpatialCard from './SpatialCard'

const TOPOLOGIES = [
  {
    id: 'linear_pipeline',
    label: '01 // LINEAR PIPELINE',
    name: 'Sequential Data Pipeline',
    tagline: 'Linear stage progression — payload enters, transforms, surfaces value.',
    category: 'Data & Logistics',
    useCases: ['Kafka / ETL Ingestion', 'Order Fulfillment', 'CI/CD Deployment'],
    nodes: [{ x: 60, y: 80 }, { x: 200, y: 80 }, { x: 340, y: 80 }, { x: 480, y: 80 }],
    edges: [[0, 1], [1, 2], [2, 3]] as [number, number][],
    color: '#4CB8C4',
  },
  {
    id: 'hub_spoke',
    label: '02 // HUB & SPOKE',
    name: 'Hub & Spoke Network',
    tagline: 'Central orchestration hub radiating communication outward to worker nodes.',
    category: 'Architecture',
    useCases: ['API Gateway Fanout', 'IoT Broker Networks', 'Microservice Routing'],
    nodes: [
      { x: 270, y: 90 },
      { x: 100, y: 30 }, { x: 440, y: 30 },
      { x: 60,  y: 130 }, { x: 480, y: 130 },
      { x: 180, y: 170 }, { x: 360, y: 170 },
    ],
    edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]] as [number, number][],
    color: '#A67C3D',
  },
  {
    id: 'warehouse_grid',
    label: '03 // SPATIAL GRID',
    name: 'Warehouse Spatial Grid',
    tagline: 'Physical spatial movement across a mapped floor layout — zone to zone.',
    category: 'Logistics',
    useCases: ['Warehouse Picking', 'Robotic Fulfillment', 'Factory Floor Flow'],
    nodes: [
      { x: 80,  y: 50  }, { x: 240, y: 50  }, { x: 400, y: 50  },
      { x: 80,  y: 130 }, { x: 240, y: 130 }, { x: 400, y: 130 },
      { x: 80,  y: 210 }, { x: 240, y: 210 }, { x: 400, y: 210 },
    ],
    edges: [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]] as [number, number][],
    color: '#6E8B5C',
  },
  {
    id: 'branching',
    label: '04 // BRANCHING FLOW',
    name: 'Branching Decision Tree',
    tagline: 'Conditional logic splits the execution path based on evaluation criteria.',
    category: 'Logic Flow',
    useCases: ['Approval Pipelines', 'Risk Evaluation', 'Dynamic Routing'],
    nodes: [
      { x: 270, y: 30  },
      { x: 150, y: 100 }, { x: 390, y: 100 },
      { x: 80,  y: 170 }, { x: 220, y: 170 }, { x: 320, y: 170 }, { x: 460, y: 170 },
    ],
    edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]] as [number, number][],
    color: '#C9D6E3',
  },
]

function SVGTopology({ nodes, edges, active }: { nodes: { x: number; y: number }[]; edges: [number, number][]; active: boolean }) {
  return (
    <svg viewBox="0 0 540 240" className="w-full h-full overflow-visible">
      <defs>
        <pattern id="tp-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#C9D6E3" strokeWidth="0.3" opacity="0.15" />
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
          stroke={active ? '#A67C3D' : '#C9D6E3'}
          strokeWidth={active ? '2' : '1'}
          opacity={active ? 0.8 : 0.3}
          className="transition-all duration-300"
        />
      ))}

      {nodes.map((n, i) => (
        <g key={i} className="transition-transform duration-300">
          <circle
            cx={n.x}
            cy={n.y}
            r={active ? '12' : '9'}
            fill="#060E18"
            stroke={active ? '#A67C3D' : '#30465C'}
            strokeWidth="2"
            className="transition-all duration-300"
          />
          {active && (
            <circle
              cx={n.x}
              cy={n.y}
              r="4"
              fill="#A67C3D"
              className="animate-ping opacity-75"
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
        <div className="mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-brass mb-3">
            // PARAMETRIC 3D SCENE TOPOLOGIES
          </p>
          <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
            Choose Your Flow Topology.
          </h2>
          <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-4">
            Every template is a pre-calculated 3D spatial curve. Define your stage steps and titles — Schematic handles camera interpolation and vector node placement.
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 mb-12">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              className={`px-4 py-1.5 font-mono text-xs uppercase tracking-widest rounded transition-colors ${
                selectedCat === cat
                  ? 'bg-brass text-blueprint-ink font-bold'
                  : 'border border-chalk-line/20 text-chalk-line/60 hover:text-chalk-line'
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
              className="rounded border border-chalk-line/15 bg-blueprint-ink/60 overflow-hidden group hover:border-brass/80"
              onMouseEnter={() => setActiveIdx(i)}
            >
              {/* SVG Graphic Container */}
              <div className="relative bg-blueprint-ink/90 h-56 p-6 border-b border-chalk-line/10">
                <span className="font-mono text-[10px] uppercase tracking-widest text-brass absolute top-4 left-4 z-10">
                  {t.label}
                </span>
                <SVGTopology nodes={t.nodes} edges={t.edges} active={activeIdx === i} />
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

                <p className="font-body text-xs text-chalk-line/60 mb-6">{t.tagline}</p>

                <div className="mb-6 flex flex-wrap gap-2">
                  {t.useCases.map((uc) => (
                    <span
                      key={uc}
                      className="rounded bg-blueprint-ink px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brass border border-brass/20"
                    >
                      {uc}
                    </span>
                  ))}
                </div>

                <Link
                  to={`/register?template=${t.id}`}
                  className="inline-flex items-center gap-2 rounded bg-brass px-6 py-2.5 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-colors"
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
