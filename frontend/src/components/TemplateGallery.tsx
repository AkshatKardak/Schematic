import { useState, useEffect, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import useReducedMotion from '../hooks/useReducedMotion'
import { useUIStore } from '../stores/uiStore'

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
    tag: 'Data / Live Updates',
    desc: 'Updates flow onto a shared stream so connected services react right away — great for notifications, orders, and live feeds.',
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
  const setActiveTemplatePreset = useUIStore((s) => s.setActiveTemplatePreset)

  const switchTo = useCallback((i: number) => {
    if (i === active) return
    setActiveTemplatePreset(i)
    if (reducedMotion) {
      setActive(i)
      return
    }
    setFading(true)
    setTimeout(() => { setActive(i); setFading(false) }, 260)
  }, [active, reducedMotion, setActiveTemplatePreset])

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
      className="bg-transparent border-t border-chalk-line/15 py-24 md:py-32 text-blueprint-paper"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Header in Translucent Panel */}
        <div className="mb-10 rounded-sm bg-blueprint-ink/75 backdrop-blur-md border border-chalk-line/15 p-6 sm:p-8">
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
              <p className="font-display text-xs md:text-sm text-chalk-line/80 mt-2 max-w-xl">
                Every template is a pre-calculated 3D spatial curve. Define your stages and Schematic positions nodes in 3D space automatically.
              </p>
            </div>
            {/* Prev / Next arrows */}
            <div className="flex gap-2 shrink-0">
              {[{ label: 'Previous', fn: prev, icon: '←' }, { label: 'Next', fn: next, icon: '→' }].map(({ label, fn, icon }) => (
                <button
                  key={label}
                  onClick={fn}
                  aria-label={label}
                  className="w-10 h-10 flex items-center justify-center rounded-sm border border-chalk-line/20 bg-[#091726] text-chalk-line/70 hover:border-brass/70 hover:text-brass font-mono text-sm transition-colors cursor-pointer"
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CAD Box Container enclosing Tabs and Preview */}
        <div className="rounded-sm border border-chalk-line/20 bg-blueprint-ink shadow-2xl overflow-hidden">
          {/* Horizontal scrollable name list inside container */}
          <div
            ref={nameListRef}
            className="flex gap-0 overflow-x-auto hide-scrollbar border-b border-chalk-line/15 bg-[#091726]"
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
                className={`shrink-0 px-5 py-3.5 border-b-2 font-mono text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  i === active
                    ? 'border-brass text-brass font-bold bg-blueprint-ink'
                    : 'border-transparent text-chalk-line/50 hover:text-chalk-line hover:bg-chalk-line/[0.03]'
                }`}
              >
                {String(i + 1).padStart(2, '0')} — {t.name}
              </button>
            ))}
          </div>

          {/* Main body: preview + meta */}
          <div
            className="flex flex-col lg:flex-row items-stretch"
            style={{
              opacity: fading ? 0 : 1,
              transform: fading ? 'scale(0.99)' : 'scale(1)',
              transition: 'opacity 240ms cubic-bezier(0.16,1,0.3,1), transform 240ms cubic-bezier(0.16,1,0.3,1)',
            }}
          >
            {/* SVG Preview Card */}
            <div className="lg:w-3/5 min-h-[320px] md:min-h-[420px] bg-[#071322] flex items-center justify-center p-6 border-b lg:border-b-0 lg:border-r border-chalk-line/15 relative">
              {/* Subtle CAD Grid Overlay */}
              <svg
                className="absolute inset-0 w-full h-full opacity-[0.05] pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
                    <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#C9D6E3" strokeWidth="0.5"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>

              <TemplateSVG id={tpl.id} />

              {/* Status / Index Badge */}
              <div className="absolute bottom-4 right-5 font-mono text-[10px] tracking-widest uppercase text-chalk-line/40 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-signal-cyan animate-pulse" />
                <span>TOPOLOGY {String(active + 1).padStart(2, '0')} / {String(TEMPLATES.length).padStart(2, '0')}</span>
              </div>
            </div>

            {/* Meta details right side */}
            <div className="lg:w-2/5 p-6 md:p-8 flex flex-col justify-between bg-blueprint-ink/90">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-signal-cyan mb-2">
                  {tpl.tag}
                </p>
                <h3 className="font-display font-bold text-2xl uppercase text-blueprint-paper mb-3">
                  {tpl.name}
                </h3>
                <p className="font-display text-sm text-chalk-line/75 leading-relaxed mb-6">
                  {tpl.desc}
                </p>

                {/* Stats Row */}
                <div className="grid grid-cols-3 gap-4 border-t border-chalk-line/10 pt-5">
                  {[
                    { label: 'Nodes', val: tpl.nodes },
                    { label: 'Edges', val: tpl.edges },
                    { label: 'Depth', val: tpl.depth },
                  ].map(({ label, val }) => (
                    <div key={label} className="bg-[#091726] p-3 rounded-sm border border-chalk-line/10 text-center">
                      <p className="font-mono font-bold text-lg text-brass">
                        {val}
                      </p>
                      <p className="font-mono text-[9px] uppercase tracking-wider text-chalk-line/50 mt-0.5">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Use Template CTA */}
              <div className="mt-8 pt-4 border-t border-chalk-line/10">
                <Link
                  to={`/register?template=${tpl.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm border border-brass/60 bg-brass/10 hover:bg-brass hover:text-blueprint-ink text-brass font-mono text-xs uppercase tracking-wider font-bold transition-all duration-200"
                >
                  Use This Template →
                </Link>
              </div>
            </div>
          </div>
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

  // Compute balanced bounding box centered in view
  const xs = c.nodes.map(([x]) => x)
  const ys = c.nodes.map(([, y]) => y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)

  const padX = 40
  const vbW = Math.max(380, maxX - minX + padX * 2)
  const vbH = Math.max(220, maxY - minY + 90)
  const vbX = minX - (vbW - (maxX - minX)) / 2
  const vbY = minY - (vbH - (maxY - minY)) / 2

  return (
    <svg
      viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
      className="w-full max-w-[480px] h-auto select-none"
      aria-hidden="true"
    >
      {/* Edge connector lines */}
      {c.edges.map(([a, b], i) => (
        <line
          key={i}
          x1={c.nodes[a][0]} y1={c.nodes[a][1]}
          x2={c.nodes[b][0]} y2={c.nodes[b][1]}
          stroke="#A67C3D" strokeWidth="1.75"
          strokeDasharray="4 3"
          opacity="0.8"
        />
      ))}

      {/* Nodes with halos and rings */}
      {c.nodes.map(([cx, cy], i) => (
        <g key={i}>
          {/* Subtle outer halo */}
          <circle cx={cx} cy={cy} r={15} fill="#4CB8C4" fillOpacity="0.08" />
          {/* Main node disk */}
          <circle cx={cx} cy={cy} r={11}
            fill="#0E2238" stroke={i === 0 ? "#A67C3D" : "#4CB8C4"} strokeWidth="1.5"
          />
          {/* Inner core */}
          <circle cx={cx} cy={cy} r={i === 0 ? 5 : 3.5} fill={i === 0 ? "#A67C3D" : "#4CB8C4"} />
          {/* Node Number */}
          <text
            x={cx}
            y={cy + 3.5}
            fill="#C9D6E3"
            fontSize="7"
            fontFamily="monospace"
            textAnchor="middle"
            fontWeight="bold"
            className="pointer-events-none select-none opacity-90"
          >
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  )
}
