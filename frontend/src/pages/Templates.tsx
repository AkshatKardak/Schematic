import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const TEMPLATES = [
  {
    id: 'linear_pipeline',
    label: '01',
    name: 'Linear Pipeline',
    tagline: 'One stage follows the next — data in, value out.',
    useCases: ['Data pipelines', 'Order fulfillment', 'Signal processing chains'],
    nodes: [
      { x: 60, y: 80 }, { x: 200, y: 80 }, { x: 340, y: 80 }, { x: 480, y: 80 },
    ],
    edges: [[0,1],[1,2],[2,3]],
  },
  {
    id: 'hub_spoke',
    label: '02',
    name: 'Hub & Spoke',
    tagline: 'One system connects to many — a central hub radiates outward.',
    useCases: ['API gateways', 'IoT device networks', 'Microservice orchestration'],
    nodes: [
      { x: 270, y: 90 },
      { x: 100, y: 30 }, { x: 440, y: 30 },
      { x: 60,  y: 130 }, { x: 480, y: 130 },
      { x: 180, y: 170 }, { x: 360, y: 170 },
    ],
    edges: [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6]],
  },
  {
    id: 'warehouse_grid',
    label: '03',
    name: 'Warehouse Grid',
    tagline: 'Physical movement across a mapped floor — zone to zone.',
    useCases: ['Warehouse logistics', 'Fulfillment routing', 'Factory floor flows'],
    nodes: [
      { x: 80,  y: 50  }, { x: 240, y: 50  }, { x: 400, y: 50  },
      { x: 80,  y: 130 }, { x: 240, y: 130 }, { x: 400, y: 130 },
      { x: 80,  y: 210 }, { x: 240, y: 210 }, { x: 400, y: 210 },
    ],
    edges: [[0,1],[1,2],[3,4],[4,5],[6,7],[7,8],[0,3],[3,6],[1,4],[4,7],[2,5],[5,8]],
  },
  {
    id: 'branching',
    label: '04',
    name: 'Branching Flow',
    tagline: 'Decisions split the path — conditions route the outcome.',
    useCases: ['Approval pipelines', 'Conditional routing', 'Decision trees'],
    nodes: [
      { x: 270, y: 30  },
      { x: 150, y: 100 }, { x: 390, y: 100 },
      { x: 80,  y: 170 }, { x: 220, y: 170 }, { x: 320, y: 170 }, { x: 460, y: 170 },
    ],
    edges: [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]],
  },
]

type NodePos = { x: number; y: number }
type Edge = [number, number]

function SchematicSVG({
  nodes, edges, active,
}: { nodes: NodePos[]; edges: Edge[]; active: boolean }) {
  const edgeRefs = useRef<(SVGLineElement | null)[]>([])
  const nodeRefs = useRef<(SVGCircleElement | null)[]>([])
  const packetRef = useRef<SVGCircleElement | null>(null)

  useEffect(() => {
    if (!active) return
    const tl = gsap.timeline()
    // Draw lines one by one
    edges.forEach((_, i) => {
      const el = edgeRefs.current[i]
      if (!el) return
      const len = el.getTotalLength?.() ?? 100
      gsap.set(el, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 })
      tl.to(el, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.out' }, i * 0.12)
    })
    // Pop nodes
    nodes.forEach((_, i) => {
      const el = nodeRefs.current[i]
      if (!el) return
      gsap.set(el, { scale: 0, transformOrigin: 'center', opacity: 0 })
      tl.to(el, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2)' }, i * 0.1 + 0.1)
    })
    // Animate packet along edges[0]
    if (edges.length > 0 && packetRef.current) {
      const pathNodes = edges.map(([a]) => nodes[a]).concat([nodes[edges[edges.length-1][1]]])
      const pts = pathNodes.map(n => `${n.x},${n.y}`).join(' ')
      tl.to(packetRef.current, {
        motionPath: { path: `M ${pts}`, autoRotate: false },
        duration: 2.2, ease: 'power1.inOut', opacity: 1,
      }, '+=0.3')
    }
    return () => { tl.kill() }
  }, [active, edges, nodes])

  return (
    <svg viewBox="0 0 540 240" width="100%" height="100%" style={{ overflow: 'visible' }}>
      {/* Grid background */}
      <defs>
        <pattern id="sg" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#C9D6E3" strokeWidth="0.3" opacity="0.18" />
        </pattern>
      </defs>
      <rect width="540" height="240" fill="url(#sg)" />

      {/* Edges */}
      {edges.map(([a, b], i) => (
        <line
          key={i}
          ref={el => { edgeRefs.current[i] = el }}
          x1={nodes[a].x} y1={nodes[a].y}
          x2={nodes[b].x} y2={nodes[b].y}
          stroke="#C9D6E3" strokeWidth="1.5" opacity="0"
          style={{ strokeDasharray: 999, strokeDashoffset: 999 }}
        />
      ))}

      {/* Nodes */}
      {nodes.map((n, i) => (
        <circle
          key={i}
          ref={el => { nodeRefs.current[i] = el }}
          cx={n.x} cy={n.y} r="10"
          fill="#0E2238" stroke="#B08D57" strokeWidth="2"
          opacity="0"
        />
      ))}

      {/* Packet */}
      <circle ref={packetRef} r="5" fill="#B08D57" opacity="0" />
    </svg>
  )
}

export default function Templates() {
  const [activeIdx, setActiveIdx] = useState<number | null>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    // Header fade-in
    if (headerRef.current) {
      gsap.fromTo(headerRef.current,
        { opacity: 0, y: 32 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: headerRef.current, start: 'top 85%' } })
    }
    // Staggered card reveals
    cardRefs.current.forEach((el, i) => {
      if (!el) return
      gsap.fromTo(el,
        { opacity: 0, y: 48, clipPath: 'inset(100% 0% 0% 0%)' },
        {
          opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.7, ease: 'power3.out', delay: i * 0.12,
          scrollTrigger: { trigger: el, start: 'top 88%' },
          onComplete: () => setActiveIdx(prev => (prev === null ? i : prev)),
        }
      )
    })
    return () => { ScrollTrigger.getAll().forEach(t => t.kill()) }
  }, [])

  return (
    <main className="min-h-screen bg-blueprint-ink">
      {/* Nav bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-chalk-line/10 bg-blueprint-ink/90 backdrop-blur-sm">
        <Link to="/" className="font-display font-bold text-brass text-xl tracking-widest uppercase">SCHEMATIC</Link>
        <div className="flex items-center gap-8">
          <Link to="/templates" className="font-mono text-xs text-brass uppercase tracking-widest">Templates</Link>
          <Link to="/examples" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">Examples</Link>
          <Link to="/pricing" className="font-mono text-xs text-chalk-line/60 uppercase tracking-widest hover:text-chalk-line transition-colors">Pricing</Link>
          <Link to="/login" className="btn-ghost !py-2 !px-4 !text-xs">Login</Link>
          <Link to="/register" className="btn-brass !py-2 !px-4 !text-xs">Get started</Link>
        </div>
      </nav>

      <div className="pt-28 pb-24 px-6 md:px-12 max-w-7xl mx-auto">
        {/* Header */}
        <div ref={headerRef} className="mb-20 opacity-0">
          <p className="section-label mb-4">Flow Templates</p>
          <h1 className="heading-display mb-6 max-w-3xl">
            Pick the topology.<br />We handle the rest.
          </h1>
          <p className="body-dark max-w-xl">
            Every template is a parameterised 3D scene. Fill in stage names,
            icons, and connection order — Schematic handles camera work,
            spacing, and animation.
          </p>
        </div>

        {/* Template grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {TEMPLATES.map((t, i) => (
            <div
              key={t.id}
              ref={el => { cardRefs.current[i] = el }}
              className="card-dark p-0 overflow-hidden cursor-pointer opacity-0 group"
              onMouseEnter={() => setActiveIdx(i)}
            >
              {/* SVG preview */}
              <div className="relative bg-blueprint-ink/60 h-52 p-4 border-b border-chalk-line/10">
                <span className="label-mono absolute top-4 left-4 z-10">{t.label}</span>
                <SchematicSVG
                  nodes={t.nodes}
                  edges={t.edges}
                  active={activeIdx === i}
                />
              </div>

              {/* Card body */}
              <div className="p-6">
                <h2 className="font-display font-bold text-blueprint-paper text-xl uppercase tracking-tight mb-2">
                  {t.name}
                </h2>
                <p className="body-dark text-sm mb-5">{t.tagline}</p>
                <ul className="flex flex-wrap gap-2 mb-6">
                  {t.useCases.map(uc => (
                    <li key={uc} className="tag">{uc}</li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className="btn-brass !py-2 !px-5 !text-xs group-hover:brightness-110 transition-all"
                >
                  Use this template →
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-24 text-center">
          <p className="label-mono mb-4">Ready to explain your product?</p>
          <Link to="/register" className="btn-brass text-base px-10 py-4">
            Start building — it's free
          </Link>
        </div>
      </div>
    </main>
  )
}
