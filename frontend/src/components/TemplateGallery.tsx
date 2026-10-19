import { useState, useEffect, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import useReducedMotion from '../hooks/useReducedMotion'

const TEMPLATES = [
  {
    id: 1,
    name: 'Linear Pipeline',
    tag: 'Software / API',
    desc: 'Request enters, stages validate, transform, and respond. Perfect for REST APIs, ETL pipelines, and request lifecycles.',
    nodes: 5,
    edges: 4,
    depth: 'Shallow',
  },
  {
    id: 2,
    name: 'Hub & Spoke',
    tag: 'Infrastructure',
    desc: 'Central coordinator dispatches to independent workers. Ideal for orchestrators, message brokers, and cloud architectures.',
    nodes: 7,
    edges: 6,
    depth: 'Medium',
  },
  {
    id: 3,
    name: 'Warehouse Grid',
    tag: 'Logistics / Industrial',
    desc: 'Parallel lanes converge at fulfilment points. Works for warehouse flows, manufacturing lines, and batch processing.',
    nodes: 9,
    edges: 10,
    depth: 'Medium',
  },
  {
    id: 4,
    name: 'Branching Tree',
    tag: 'Decision / ML',
    desc: 'Root splits into weighted branches. Built for decision trees, model routing, A/B flows, and conditional logic.',
    nodes: 8,
    edges: 7,
    depth: 'Deep',
  },
  {
    id: 5,
    name: 'Mesh Network',
    tag: 'Cybersecurity / IoT',
    desc: 'All nodes hold peer connections. Use for distributed systems, P2P networks, and zero-trust security architectures.',
    nodes: 10,
    edges: 15,
    depth: 'Deep',
  },
  {
    id: 6,
    name: 'Ring Topology',
    tag: 'Networking / Blockchain',
    desc: 'Nodes form a closed loop with bidirectional flow. For consensus protocols, token rings, and circular state machines.',
    nodes: 6,
    edges: 6,
    depth: 'Shallow',
  },
  {
    id: 7,
    name: 'Layered Stack',
    tag: 'Cloud Architecture',
    desc: 'Horizontal tiers pass data downward. Maps cleanly to OSI model, microservice layers, and cloud stack diagrams.',
    nodes: 8,
    edges: 8,
    depth: 'Medium',
  },
  {
    id: 8,
    name: 'Event Stream',
    tag: 'Data / Analytics',
    desc: 'Producers push events to a bus; consumers subscribe and react. For Kafka pipelines, real-time analytics, and CQRS.',
    nodes: 9,
    edges: 11,
    depth: 'Shallow',
  },
]

export default function TemplateGallery() {
  const [active, setActive] = useState(0)
  const [fading, setFading] = useState(false)
  const nameListRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const reducedMotion = useReducedMotion()

  const switchTo = useCallback((i: number) => {
    if (i === active) return
    if (reducedMotion) {
      setActive(i)
      return
    }
    setFading(true)
    setTimeout(() => { setActive(i); setFading(false) }, 260)
  }, [active, reducedMotion])

  const prev = () => switchTo((active - 1 + TEMPLATES.length) % TEMPLATES.length)
  const next = () => switchTo((active + 1) % TEMPLATES.length)

  // Scroll active name into view
  useEffect(() => {
    if (typeof itemRefs.current[active]?.scrollIntoView === 'function') {
      itemRefs.current[active]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }
  }, [active])

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const tpl = TEMPLATES[active]

  return (
    <section
      id="templates"
      aria-label="Parametric 3D Topologies Gallery"
      className="bg-blueprint-ink border-t border-chalk-line/15 py-24 md:py-32 overflow-hidden text-blueprint-paper"
    >
      {/* Header with consistent section grammar */}
      <div className="px-6 md:px-16 lg:px-32 mb-12">
        <div className="flex items-center gap-6 mb-4">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
            PARAMETRIC TOPOLOGIES
          </p>
          <span className="flex-1 h-px bg-chalk-line/15" />
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h2
              className="font-display font-bold uppercase text-chalk-line"
              style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)', lineHeight: 1.1, letterSpacing: '-0.01em' }}
            >
              8 Parametric Flow Topologies
            </h2>
            <p className="font-display text-xs md:text-sm text-chalk-line/70 mt-2 max-w-xl">
              Every template is a pre-calculated 3D spatial curve. Define your stages and Schematic positions nodes in 3D space automatically.
            </p>
          </div>
          {/* Prev / Next arrows */}
          <div className="flex gap-2">
            {[{ label: 'Previous', fn: prev, icon: '←' }, { label: 'Next', fn: next, icon: '→' }].map(({ label, fn, icon }) => (
              <button
                key={label}
                onClick={fn}
                aria-label={label}
                style={{
                  width: 40, height: 40,
                  border: '1px solid rgba(201,214,227,0.15)',
                  background: 'transparent',
                  color: 'rgba(201,214,227,0.5)',
                  cursor: 'pointer',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.875rem',
                  transition: 'border-color 200ms, color 200ms',
                }}
                onMouseEnter={(e) => { const t = e.currentTarget; t.style.borderColor = 'rgba(166,124,61,0.7)'; t.style.color = '#A67C3D' }}
                onMouseLeave={(e) => { const t = e.currentTarget; t.style.borderColor = 'rgba(201,214,227,0.15)'; t.style.color = 'rgba(201,214,227,0.5)' }}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Horizontal scrollable name list */}
      <div
        ref={nameListRef}
        className="flex gap-0 overflow-x-auto hide-scrollbar border-y border-chalk-line/10 mb-0"
        style={{ scrollbarWidth: 'none' }}
        role="tablist"
        aria-label="Template list"
      >
        {TEMPLATES.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => { itemRefs.current[i] = el }}
            role="tab"
            aria-selected={i === active}
            onClick={() => switchTo(i)}
            style={{
              flexShrink: 0,
              padding: '1rem 1.5rem',
              border: 'none',
              borderBottom: i === active ? '2px solid #A67C3D' : '2px solid transparent',
              background: 'transparent',
              cursor: 'pointer',
              transition: 'all 250ms cubic-bezier(0.16,1,0.3,1)',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.6875rem',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: i === active ? '#A67C3D' : 'rgba(201,214,227,0.35)',
                transition: 'color 250ms',
              }}
            >
              {String(i + 1).padStart(2, '0')} — {t.name}
            </span>
          </button>
        ))}
      </div>

      {/* Main body: preview + meta */}
      <div
        className="flex flex-col md:flex-row"
        style={{
          opacity:    fading ? 0 : 1,
          transform:  fading ? 'scale(0.985)' : 'scale(1)',
          transition: 'opacity 260ms cubic-bezier(0.16,1,0.3,1), transform 260ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* SVG Preview */}
        <div
          className="md:w-3/5"
          style={{
            height: 'clamp(280px, 38vw, 500px)',
            background: 'rgba(30,55,80,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRight: '1px solid rgba(201,214,227,0.08)',
            position: 'relative',
          }}
        >
          {/* Grid overlay */}
          <svg
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.04 }}
            aria-hidden="true"
          >
            <defs>
              <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#C9D6E3" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>

          <TemplateSVG id={tpl.id} />

          {/* Index badge */}
          <p
            style={{
              position: 'absolute', bottom: 16, right: 20,
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.5625rem', letterSpacing: '0.18em', textTransform: 'uppercase',
              color: 'rgba(201,214,227,0.2)',
            }}
          >
            {String(active + 1).padStart(2, '0')} / {String(TEMPLATES.length).padStart(2, '0')}
          </p>
        </div>

        {/* Meta panel */}
        <div
          className="md:w-2/5 flex flex-col justify-between px-8 py-10 md:py-14"
          style={{ borderTop: '1px solid rgba(201,214,227,0.08)' }}
        >
          <div>
            <p className="label-mono mb-2" style={{ color: '#4CB8C4' }}>{tpl.tag}</p>
            <h3
              className="font-display font-bold uppercase text-blueprint-paper mb-5"
              style={{ fontSize: 'clamp(1.25rem, 2vw, 1.75rem)', letterSpacing: '-0.01em' }}
            >
              {tpl.name}
            </h3>
            <p className="body-dark text-sm mb-8" style={{ maxWidth: '320px' }}>{tpl.desc}</p>

            {/* Stats row */}
            <div className="flex gap-8">
              {[
                { label: 'Nodes',   val: tpl.nodes },
                { label: 'Edges',   val: tpl.edges },
                { label: 'Depth',   val: tpl.depth },
              ].map(({ label, val }) => (
                <div key={label}>
                  <p
                    className="font-mono font-bold text-blueprint-paper"
                    style={{ fontSize: 'clamp(1.25rem, 2vw, 1.75rem)', letterSpacing: '-0.02em' }}
                  >
                    {val}
                  </p>
                  <p
                    className="font-mono uppercase"
                    style={{ fontSize: '0.5625rem', letterSpacing: '0.15em', color: 'rgba(201,214,227,0.3)', marginTop: '0.25rem' }}
                  >
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Use template CTA */}
          <Link
            to={`/register?template=${tpl.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`}
            style={{
              marginTop: '2.5rem',
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.625rem 1.25rem',
              border: '1px solid rgba(166,124,61,0.5)',
              background: 'transparent',
              color: '#A67C3D',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.6875rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              textDecoration: 'none',
              cursor: 'pointer',
              transition: 'background 200ms, border-color 200ms',
              alignSelf: 'flex-start',
            }}
            onMouseEnter={(e) => { const t = e.currentTarget; t.style.background = 'rgba(166,124,61,0.1)'; t.style.borderColor = 'rgba(166,124,61,0.9)' }}
            onMouseLeave={(e) => { const t = e.currentTarget; t.style.background = 'transparent'; t.style.borderColor = 'rgba(166,124,61,0.5)' }}
          >
            Use This Template →
          </Link>
        </div>
      </div>

      <style>{`.hide-scrollbar::-webkit-scrollbar { display: none; }`}</style>
    </section>
  )
}

function TemplateSVG({ id }: { id: number }) {
  type Config = { nodes: [number, number][]; edges: [number, number][] }
  const configs: Record<number, Config> = {
    // Linear pipeline
    1: { nodes: [[60,190],[140,190],[220,190],[300,190],[380,190]], edges: [[0,1],[1,2],[2,3],[3,4]] },
    // Hub & spoke
    2: { nodes: [[220,190],[100,110],[220,80],[340,110],[340,270],[220,300],[100,270]], edges: [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6]] },
    // Warehouse grid
    3: { nodes: [[80,90],[200,90],[320,90],[80,190],[200,190],[320,190],[140,290],[260,290]], edges: [[0,3],[1,4],[2,5],[3,6],[4,6],[4,7],[5,7]] },
    // Branching tree
    4: { nodes: [[220,60],[130,150],[310,150],[80,250],[180,250],[260,250],[360,250]], edges: [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]] },
    // Mesh
    5: { nodes: [[220,60],[100,140],[340,140],[60,260],[180,300],[260,300],[380,260],[220,200]], edges: [[0,1],[0,2],[1,2],[1,3],[1,7],[2,6],[2,7],[3,4],[4,7],[5,7],[6,5]] },
    // Ring
    6: { nodes: [[220,60],[350,150],[350,270],[220,340],[90,270],[90,150]], edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]] },
    // Layered stack
    7: { nodes: [[220,60],[140,150],[300,150],[100,250],[220,250],[340,250],[220,330]], edges: [[0,1],[0,2],[1,3],[1,4],[2,4],[2,5],[3,6],[4,6],[5,6]] },
    // Event stream
    8: { nodes: [[60,190],[180,100],[180,190],[180,280],[340,100],[340,190],[340,280],[440,190]], edges: [[0,2],[2,1],[2,3],[1,4],[2,5],[3,6],[4,7],[5,7],[6,7]] },
  }

  const c = configs[id] ?? configs[1]

  // Compute bounding box to fit
  const xs = c.nodes.map(([x]) => x)
  const ys = c.nodes.map(([, y]) => y)
  const pad = 32
  const vbX  = Math.min(...xs) - pad
  const vbY  = Math.min(...ys) - pad
  const vbW  = Math.max(...xs) - Math.min(...xs) + pad * 2
  const vbH  = Math.max(...ys) - Math.min(...ys) + pad * 2

  return (
    <svg
      viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
      style={{ width: '70%', maxWidth: '420px', height: 'auto' }}
      aria-hidden="true"
    >
      {c.edges.map(([a, b], i) => (
        <line
          key={i}
          x1={c.nodes[a][0]} y1={c.nodes[a][1]}
          x2={c.nodes[b][0]} y2={c.nodes[b][1]}
          stroke="rgba(166,124,61,0.4)" strokeWidth="1"
          strokeDasharray="4 3"
        />
      ))}
      {c.nodes.map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={8}
            fill="rgba(14,34,56,0.95)" stroke="#C9D6E3" strokeWidth="1"
          />
          {i === 0 && <circle cx={cx} cy={cy} r={3.5} fill="#A67C3D" />}
        </g>
      ))}
    </svg>
  )
}
