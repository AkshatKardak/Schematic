import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import SpatialCard from '../components/SpatialCard'

interface TemplateItem {
  id: string
  label: string
  name: string
  tagline: string
  category: string
  complexity: 'Standard' | 'Intermediate' | 'Advanced'
  nodeCount: number
  useCases: string[]
  nodes2D: { x: number; y: number }[]
  edges2D: [number, number][]
  nodes3D: [number, number, number][]
  edges3D: [number, number][]
  color: string
}

const TEMPLATES: TemplateItem[] = [
  {
    id: 'linear_pipeline',
    label: 'LINEAR PIPELINE',
    name: 'Sequential Data Pipeline',
    tagline: 'Linear stage progression — payload enters, transforms, and surfaces value downstream.',
    category: 'Data & Logistics',
    complexity: 'Standard',
    nodeCount: 4,
    useCases: ['Kafka / ETL Ingestion', 'Order Fulfillment', 'CI/CD Deployment'],
    nodes2D: [{ x: 60, y: 120 }, { x: 200, y: 120 }, { x: 340, y: 120 }, { x: 480, y: 120 }],
    edges2D: [[0, 1], [1, 2], [2, 3]],
    nodes3D: [[-1.8, 0, 0], [-0.6, 0, 0], [0.6, 0, 0], [1.8, 0, 0]],
    edges3D: [[0, 1], [1, 2], [2, 3]],
    color: '#4CB8C4',
  },
  {
    id: 'hub_spoke',
    label: 'ORCHESTRATION',
    name: 'Hub & Spoke Network',
    tagline: 'Central orchestration hub radiating communication outward to worker nodes.',
    category: 'Architecture',
    complexity: 'Intermediate',
    nodeCount: 7,
    useCases: ['API Gateway Fanout', 'IoT Broker Networks', 'Microservice Routing'],
    nodes2D: [
      { x: 270, y: 120 },
      { x: 100, y: 40 }, { x: 440, y: 40 },
      { x: 60, y: 140 }, { x: 480, y: 140 },
      { x: 180, y: 200 }, { x: 360, y: 200 },
    ],
    edges2D: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]],
    nodes3D: [
      [0, 0, 0],
      [-1.3, 1.1, 0.4], [1.3, 1.1, -0.4],
      [-1.6, -0.2, -0.5], [1.6, -0.2, 0.5],
      [-0.8, -1.2, 0.3], [0.8, -1.2, -0.3],
    ],
    edges3D: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]],
    color: '#A67C3D',
  },
  {
    id: 'warehouse_grid',
    label: 'SPATIAL GRID',
    name: 'Warehouse Spatial Grid',
    tagline: 'Physical spatial movement across a mapped floor layout — zone to zone.',
    category: 'Logistics',
    complexity: 'Advanced',
    nodeCount: 9,
    useCases: ['Warehouse Picking', 'Robotic Fulfillment', 'Factory Floor Flow'],
    nodes2D: [
      { x: 80, y: 50 }, { x: 270, y: 50 }, { x: 460, y: 50 },
      { x: 80, y: 120 }, { x: 270, y: 120 }, { x: 460, y: 120 },
      { x: 80, y: 190 }, { x: 270, y: 190 }, { x: 460, y: 190 },
    ],
    edges2D: [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]],
    nodes3D: [
      [-1.2, 0.9, 0], [0, 0.9, 0], [1.2, 0.9, 0],
      [-1.2, 0, 0], [0, 0, 0], [1.2, 0, 0],
      [-1.2, -0.9, 0], [0, -0.9, 0], [1.2, -0.9, 0],
    ],
    edges3D: [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]],
    color: '#6E8B5C',
  },
  {
    id: 'branching',
    label: 'CONDITIONAL',
    name: 'Branching Decision Tree',
    tagline: 'Conditional logic splits the execution path based on dynamic evaluation criteria.',
    category: 'Logic Flow',
    complexity: 'Intermediate',
    nodeCount: 7,
    useCases: ['Approval Pipelines', 'Risk Evaluation', 'Dynamic Routing'],
    nodes2D: [
      { x: 270, y: 35 },
      { x: 150, y: 110 }, { x: 390, y: 110 },
      { x: 80, y: 185 }, { x: 220, y: 185 }, { x: 320, y: 185 }, { x: 460, y: 185 },
    ],
    edges2D: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]],
    nodes3D: [
      [-1.6, 0, 0],
      [-0.4, 0.9, 0.3], [-0.4, -0.9, -0.3],
      [1.4, 1.3, 0.5], [1.4, 0.5, 0.1], [1.4, -0.5, -0.1], [1.4, -1.3, -0.5],
    ],
    edges3D: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]],
    color: '#C9D6E3',
  },
  {
    id: 'event_driven_mesh',
    label: 'PUB/SUB MESH',
    name: 'Event-Driven Mesh',
    tagline: 'Decoupled event producers, distributed broker topics, and subscriber workers with dead-letter queue.',
    category: 'Architecture',
    complexity: 'Advanced',
    nodeCount: 6,
    useCases: ['Kafka Event Streaming', 'Financial Ledger Events', 'High-Throughput Webhooks'],
    nodes2D: [
      { x: 80, y: 60 }, { x: 80, y: 160 },
      { x: 260, y: 110 },
      { x: 440, y: 60 }, { x: 440, y: 160 },
      { x: 260, y: 200 },
    ],
    edges2D: [[0, 2], [1, 2], [2, 3], [2, 4], [2, 5]],
    nodes3D: [
      [-1.8, 0.8, 0], [-1.8, -0.8, 0],
      [0, 0, 0],
      [1.8, 0.8, 0], [1.8, -0.8, 0],
      [0, -1.5, 0],
    ],
    edges3D: [[0, 2], [1, 2], [2, 3], [2, 4], [2, 5]],
    color: '#4CB8C4',
  },
  {
    id: 'cqrs_event_sourcing',
    label: 'CQRS PATTERN',
    name: 'CQRS & Event Sourcing',
    tagline: 'Separates write commands from read queries using an immutable event journal and projection sync.',
    category: 'Architecture',
    complexity: 'Advanced',
    nodeCount: 6,
    useCases: ['Banking Systems', 'State Machine Auditing', 'Read-Heavy Analytics'],
    nodes2D: [
      { x: 90, y: 60 }, { x: 260, y: 60 }, { x: 430, y: 60 },
      { x: 430, y: 170 }, { x: 260, y: 170 }, { x: 90, y: 170 },
    ],
    edges2D: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
    nodes3D: [
      [-1.6, 0.9, 0], [0, 0.9, 0], [1.6, 0.9, 0],
      [1.6, -0.9, 0], [0, -0.9, 0], [-1.6, -0.9, 0],
    ],
    edges3D: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
    color: '#A67C3D',
  },
  {
    id: 'microservices_dag',
    label: 'SERVICE DAG',
    name: 'Microservices Directed Graph',
    tagline: 'Multi-tier microservice architecture with API ingress, service mesh communication, and database clusters.',
    category: 'Architecture',
    complexity: 'Advanced',
    nodeCount: 6,
    useCases: ['Cloud Microservices', 'Kubernetes Mesh', 'Enterprise Gateways'],
    nodes2D: [
      { x: 70, y: 115 },
      { x: 200, y: 60 }, { x: 200, y: 170 },
      { x: 340, y: 60 }, { x: 340, y: 170 },
      { x: 470, y: 115 },
    ],
    edges2D: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]],
    nodes3D: [
      [-2, 0, 0],
      [-0.7, 1, 0.4], [-0.7, -1, -0.4],
      [0.7, 1, -0.4], [0.7, -1, 0.4],
      [2, 0, 0],
    ],
    edges3D: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]],
    color: '#6E8B5C',
  },
  {
    id: 'serverless_edge',
    label: 'EDGE & SERVERLESS',
    name: 'Global Edge & Serverless KV',
    tagline: 'Worldwide CDN Anycast edge nodes routing to low-latency serverless workers and origin failover.',
    category: 'Data & Logistics',
    complexity: 'Intermediate',
    nodeCount: 6,
    useCases: ['Edge Compute', 'Global Content Delivery', 'Serverless APIs'],
    nodes2D: [
      { x: 60, y: 115 },
      { x: 190, y: 40 }, { x: 190, y: 115 }, { x: 190, y: 190 },
      { x: 350, y: 115 },
      { x: 480, y: 115 },
    ],
    edges2D: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5]],
    nodes3D: [
      [-2.2, 0, 0],
      [-0.8, 1.2, 0], [-0.8, 0, 0], [-0.8, -1.2, 0],
      [0.8, 0, 0],
      [2.2, 0, 0],
    ],
    edges3D: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5]],
    color: '#D9415D',
  },
]

// ─── 3D WebGL Scene Component for Templates ──────────────────────────────────
function Scene3DPreview({ template, active }: { template: TemplateItem; active: boolean }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'demand'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 4.5], fov: 45 }}
      gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
    >
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 4]} intensity={1} color="#C9D6E3" />
      <OrbitControls enableZoom={false} autoRotate={active} autoRotateSpeed={2.5} />

      {template.nodes3D.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh>
            <boxGeometry args={[0.28, 0.28, 0.28]} />
            <meshStandardMaterial
              color={i === 0 ? '#4CB8C4' : template.color}
              wireframe={!active}
              roughness={0.2}
              metalness={0.6}
            />
          </mesh>
        </group>
      ))}

      {template.edges3D.map(([a, b], i) => (
        <Line
          key={i}
          points={[template.nodes3D[a], template.nodes3D[b]]}
          color={active ? '#A67C3D' : '#30465C'}
          lineWidth={active ? 1.8 : 1.2}
          transparent
          opacity={active ? 0.9 : 0.4}
        />
      ))}
    </Canvas>
  )
}

// ─── 2D SVG Topology Component for Templates ──────────────────────────────────
function SchematicSVG({ nodes, edges, active, color }: { nodes: { x: number; y: number }[]; edges: [number, number][]; active: boolean; color: string }) {
  return (
    <svg viewBox="0 0 540 240" className="w-full h-full overflow-visible">
      <defs>
        <pattern id="sg-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#C9D6E3" strokeWidth="0.3" opacity="0.12" />
        </pattern>
      </defs>
      <rect width="540" height="240" fill="url(#sg-grid)" />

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

// ─── Main Templates Component ────────────────────────────────────────────────
export default function Templates() {
  const [activeIdx, setActiveIdx] = useState<number | null>(0)
  const [selectedCat, setSelectedCat] = useState<string>('All')
  const [viewModes, setViewModes] = useState<Record<string, '2D' | '3D'>>({})

  const categories = ['All', 'Data & Logistics', 'Architecture', 'Logistics', 'Logic Flow']

  const filteredTemplates = TEMPLATES.filter(
    (t) => selectedCat === 'All' || t.category === selectedCat
  )

  const toggleViewMode = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setViewModes((prev) => ({
      ...prev,
      [id]: prev[id] === '3D' ? '2D' : '3D',
    }))
  }

  return (
    <main className="min-h-screen bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink">
      {/* Top Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-chalk-line/15 bg-blueprint-ink/90 backdrop-blur-md">
        <Link to="/" className="font-heading font-extrabold text-brass text-xl tracking-widest uppercase hover:text-polished-brass transition-colors">
          SCHEMATIC
        </Link>
        <div className="flex items-center gap-8">
          <Link to="/templates" className="font-mono text-xs text-brass uppercase tracking-widest font-bold border-b border-brass pb-0.5">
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
          <Link to="/register" className="rounded bg-brass px-4 py-2 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-colors shadow-md">
            Get Started →
          </Link>
        </div>
      </nav>

      <div className="pt-32 pb-24 px-6 md:px-12 max-w-7xl mx-auto">
        {/* Header Banner */}
        <div className="mb-12 border-b border-chalk-line/10 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-signal-cyan animate-pulse" />
              <span className="font-mono text-xs uppercase tracking-widest text-brass font-bold">
                // PARAMETERIZED 3D SCENE TOPOLOGIES
              </span>
            </div>
            <h1 className="font-heading text-4xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
              Choose Your Flow Topology.
            </h1>
            <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-3 leading-relaxed">
              Every template is a pre-calculated 3D spatial curve. Define your stage steps and titles — Schematic handles camera interpolation and vector node placement.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-blueprint-ink/80 border border-chalk-line/15 rounded p-3 font-mono text-xs text-chalk-line/70">
            <span className="text-brass font-bold">4 TOPOLOGIES</span>
            <span>//</span>
            <span className="text-signal-cyan">3D SPATIAL READY</span>
          </div>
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
              {cat} {cat === 'All' ? `(${TEMPLATES.length})` : ''}
            </button>
          ))}
        </div>

        {/* Templates Grid with Spatial 3D Tilt Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredTemplates.map((t, i) => {
            const is3D = viewModes[t.id] === '3D'
            const isActive = activeIdx === i

            return (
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
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-widest text-chalk-line/40 rounded border border-chalk-line/15 px-2 py-0.5">
                      {t.complexity}
                    </span>
                    <button
                      onClick={(e) => toggleViewMode(t.id, e)}
                      className="font-mono text-[9px] uppercase tracking-widest rounded border border-signal-cyan/40 bg-signal-cyan/10 text-signal-cyan px-2 py-0.5 hover:bg-signal-cyan/20 transition-colors font-semibold"
                    >
                      {is3D ? 'MODE: 3D SPATIAL' : 'MODE: 2D VECTOR'} ↺
                    </button>
                  </div>
                </div>

                {/* Graphic Canvas / SVG Preview */}
                <div className="relative bg-blueprint-ink/95 h-60 p-4 border-b border-chalk-line/10 overflow-hidden">
                  {is3D ? (
                    <Scene3DPreview template={t} active={isActive} />
                  ) : (
                    <SchematicSVG nodes={t.nodes2D} edges={t.edges2D} active={isActive} color={t.color} />
                  )}

                  {/* Corner Specs Overlay */}
                  <div className="absolute bottom-3 left-4 font-mono text-[9px] text-chalk-line/40 uppercase tracking-widest pointer-events-none">
                    NODES: {t.nodeCount} // EDGES: {t.edges2D.length}
                  </div>
                  <div className="absolute bottom-3 right-4 font-mono text-[9px] text-brass uppercase tracking-widest pointer-events-none">
                    CAMERA: INTERPOLATED
                  </div>
                </div>

                {/* Card Text Content */}
                <div className="p-8">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-heading font-bold text-chalk-line text-xl uppercase tracking-tight group-hover:text-brass transition-colors">
                      {t.name}
                    </h2>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-signal-cyan rounded border border-signal-cyan/20 bg-signal-cyan/5 px-2.5 py-1">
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
            )
          })}
        </div>

        {/* Footer Prompt */}
        <div className="mt-20 rounded border border-chalk-line/20 p-10 text-center bg-blueprint-ink/60 backdrop-blur-md shadow-2xl relative overflow-hidden">
          <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-brass/10 blur-3xl" />
          <p className="font-mono text-xs uppercase tracking-widest text-brass mb-3 font-bold">// CUSTOM ARCHITECTURE</p>
          <h2 className="font-heading text-2xl md:text-3xl font-bold uppercase tracking-tight text-chalk-line mb-4">
            Need a custom non-standard topology?
          </h2>
          <p className="font-body text-xs text-chalk-line/70 max-w-md mx-auto mb-6 leading-relaxed">
            Paste your raw technical document into our Markdown compiler to extract custom stage candidates automatically.
          </p>
          <Link to="/register" className="inline-block rounded bg-brass px-8 py-3.5 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-[color,background-color,border-color,opacity,transform] transform active:scale-[0.99] shadow-lg">
            Try Markdown Compiler →
          </Link>
        </div>
      </div>
    </main>
  )
}
