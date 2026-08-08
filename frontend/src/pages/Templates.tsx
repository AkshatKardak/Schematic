import { useState } from 'react'
import { Link } from 'react-router-dom'
import SpatialCard from '../components/SpatialCard'

const TEMPLATES = [
  {
    id: 'linear_pipeline',
    label: '01 // LINEAR',
    name: 'Sequential Data Pipeline',
    tagline: 'Linear stage progression — payload enters, transforms, surfaces value.',
    category: 'Data & Logistics',
    useCases: ['Kafka / ETL Ingestion', 'Order Fulfillment', 'CI/CD Deployment'],
    nodes: [
      { x: 60, y: 80 }, { x: 200, y: 80 }, { x: 340, y: 80 }, { x: 480, y: 80 },
    ],
    edges: [[0, 1], [1, 2], [2, 3]] as [number, number][],
  },
  {
    id: 'hub_spoke',
    label: '02 // ORCHESTRATION',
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
  },
  {
    id: 'branching',
    label: '04 // CONDITIONAL',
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
  },
]

type NodePos = { x: number; y: number }
type Edge = [number, number]

function SchematicSVG({ nodes, edges, active }: { nodes: NodePos[]; edges: Edge[]; active: boolean }) {
  return (
    <svg viewBox="0 0 540 240" className="w-full h-full overflow-visible">
      <defs>
        <pattern id="sg-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#C9D6E3" strokeWidth="0.3" opacity="0.15" />
        </pattern>
      </defs>
      <rect width="540" height="240" fill="url(#sg-grid)" />

      {/* Edges */}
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

      {/* Nodes */}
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

export default function Templates() {
  const [activeIdx, setActiveIdx] = useState<number | null>(0)
  const [selectedCat, setSelectedCat] = useState<string>('All')

  const categories = ['All', 'Data & Logistics', 'Architecture', 'Logistics', 'Logic Flow']

  const filteredTemplates = TEMPLATES.filter(
    (t) => selectedCat === 'All' || t.category === selectedCat
  )

  return (
    <main className="min-h-screen bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink">
      {/* Top Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-chalk-line/10 bg-blueprint-ink/90 backdrop-blur-md">
        <Link to="/" className="font-heading font-bold text-brass text-xl tracking-widest uppercase">
          SCHEMATIC
        </Link>
        <div className="flex items-center gap-8">
          <Link to="/templates" className="font-mono text-xs text-brass uppercase tracking-widest font-bold">
            Topologies
          </Link>
          <Link to="/examples" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">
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
            // PARAMETERIZED 3D SCENE TOPOLOGIES
          </p>
          <h1 className="font-heading text-4xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line mb-6 max-w-3xl">
            Choose Your Flow Topology.
          </h1>
          <p className="font-body text-sm text-chalk-line/60 max-w-xl">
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
          {filteredTemplates.map((t, i) => (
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
                <SchematicSVG nodes={t.nodes} edges={t.edges} active={activeIdx === i} />
              </div>

              {/* Card Text Content */}
              <div className="p-8">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-heading font-bold text-chalk-line text-xl uppercase tracking-tight group-hover:text-brass transition-colors">
                    {t.name}
                  </h2>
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

        {/* Footer Prompt */}
        <div className="mt-20 rounded border border-chalk-line/20 p-10 text-center bg-blueprint-ink/40 backdrop-blur-sm">
          <p className="font-mono text-xs uppercase tracking-widest text-brass mb-3">// CUSTOM ARCHITECTURE</p>
          <h2 className="font-heading text-2xl font-bold uppercase tracking-tight text-chalk-line mb-4">
            Need a custom non-standard topology?
          </h2>
          <p className="font-body text-xs text-chalk-line/60 max-w-md mx-auto mb-6">
            Paste your raw technical document into our Markdown compiler to extract custom stage candidates automatically.
          </p>
          <Link to="/register" className="inline-block rounded bg-brass px-8 py-3 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-colors">
            Try Markdown Compiler →
          </Link>
        </div>
      </div>
    </main>
  )
}
