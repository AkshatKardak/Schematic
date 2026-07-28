// Section 5 — Template Gallery
// Sazabi inspiration: camera-cut template switch (no carousel slide),
// large template name, keyboard nav, dot tablist.
import { useState, useEffect, useCallback } from 'react'
import Spinner from './Spinner'

const TEMPLATES = [
  { id: 1, name: 'Cloud Architecture',  tag: 'Infrastructure' },
  { id: 2, name: 'Manufacturing',        tag: 'Industrial' },
  { id: 3, name: 'Warehouse',            tag: 'Logistics' },
  { id: 4, name: 'Energy Grid',          tag: 'Utilities' },
  { id: 5, name: 'Healthcare',           tag: 'Medical' },
  { id: 6, name: 'Cybersecurity',        tag: 'Security' },
  { id: 7, name: 'Robotics',             tag: 'Automation' },
  { id: 8, name: 'API Pipeline',         tag: 'Software' },
]

export default function TemplateGallery() {
  const [active,  setActive]  = useState(0)
  const [fading,  setFading]  = useState(false)

  const switchTo = useCallback((i: number) => {
    if (i === active) return
    setFading(true)
    setTimeout(() => { setActive(i); setFading(false) }, 280)
  }, [active])

  const prev = () => switchTo((active - 1 + TEMPLATES.length) % TEMPLATES.length)
  const next = () => switchTo((active + 1) % TEMPLATES.length)

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft')  prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const tpl = TEMPLATES[active]

  return (
    <section
      id="templates"
      className="bg-blueprint-ink border-t border-chalk-line/10 py-24 md:py-32 px-6 md:px-16 lg:px-32"
    >
      <p className="section-label mb-10">Templates</p>

      {/* Template name — camera-cut on switch */}
      <div
        style={{
          opacity:    fading ? 0 : 1,
          transform:  fading ? 'scale(0.97)' : 'scale(1)',
          transition: 'opacity 280ms cubic-bezier(0.16,1,0.3,1), transform 280ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <p className="label-mono mb-2" style={{ color: '#4CB8C4' }}>{tpl.tag}</p>
        <h2
          className="font-display font-bold uppercase text-blueprint-paper"
          style={{ fontSize: 'clamp(2rem, 5vw, 4rem)', lineHeight: 1.0, letterSpacing: '-0.02em' }}
        >
          {tpl.name}
        </h2>
      </div>

      {/* Canvas / preview area */}
      <div
        className="relative mt-10 border border-chalk-line/10 overflow-hidden"
        style={{ height: 'clamp(260px, 40vw, 440px)', background: 'rgba(48,70,92,0.25)' }}
      >
        {/* Camera-cut fade */}
        <div
          style={{
            position: 'absolute', inset: 0,
            opacity:  fading ? 1 : 0,
            background: '#0E2238',
            transition: 'opacity 280ms',
            zIndex: 2, pointerEvents: 'none',
          }}
        />

        {/* SVG wireframe preview */}
        <div
          style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <TemplateSVG id={tpl.id} />
        </div>

        {/* Prev / Next */}
        <button
          onClick={prev}
          aria-label="Previous template"
          style={{
            position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)',
            zIndex: 3,
            width: '40px', height: '40px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(201,214,227,0.15)',
            color: 'rgba(201,214,227,0.5)',
            background: 'rgba(14,34,56,0.6)',
            cursor: 'pointer',
            transition: 'border-color 200ms, color 200ms',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(166,124,61,0.6)'; (e.currentTarget as HTMLElement).style.color = '#A67C3D' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(201,214,227,0.15)'; (e.currentTarget as HTMLElement).style.color = 'rgba(201,214,227,0.5)' }}
        >
          ←
        </button>
        <button
          onClick={next}
          aria-label="Next template"
          style={{
            position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)',
            zIndex: 3,
            width: '40px', height: '40px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(201,214,227,0.15)',
            color: 'rgba(201,214,227,0.5)',
            background: 'rgba(14,34,56,0.6)',
            cursor: 'pointer',
            transition: 'border-color 200ms, color 200ms',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(166,124,61,0.6)'; (e.currentTarget as HTMLElement).style.color = '#A67C3D' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(201,214,227,0.15)'; (e.currentTarget as HTMLElement).style.color = 'rgba(201,214,227,0.5)' }}
        >
          →
        </button>

        {/* Template index label — top right */}
        <p
          style={{
            position: 'absolute', top: '16px', right: '16px', zIndex: 3,
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.625rem', letterSpacing: '0.15em',
            textTransform: 'uppercase', color: 'rgba(201,214,227,0.25)',
          }}
        >
          {String(active + 1).padStart(2, '0')} / {String(TEMPLATES.length).padStart(2, '0')}
        </p>
      </div>

      {/* Dot nav */}
      <div
        role="tablist"
        aria-label="Template selector"
        className="flex items-center gap-3 mt-8"
      >
        {TEMPLATES.map((t, i) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={i === active}
            aria-label={t.name}
            onClick={() => switchTo(i)}
            style={{
              width: i === active ? '24px' : '8px',
              height: '2px',
              border: 'none',
              cursor: 'pointer',
              background: i === active ? '#A67C3D' : 'rgba(201,214,227,0.2)',
              borderRadius: '1px',
              transition: 'all 300ms cubic-bezier(0.16,1,0.3,1)',
            }}
          />
        ))}
      </div>
    </section>
  )
}

// Each template gets a unique SVG wireframe layout
function TemplateSVG({ id }: { id: number }) {
  const configs: Record<number, { nodes: [number,number][]; edges: [number,number][] }> = {
    1: { nodes: [[200,80],[80,180],[200,180],[320,180],[80,280],[200,280],[320,280]], edges: [[0,1],[0,2],[0,3],[1,4],[2,5],[3,6]] },
    2: { nodes: [[80,80],[200,80],[320,80],[80,200],[200,200],[320,200],[200,300]], edges: [[0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[4,5],[4,6]] },
    3: { nodes: [[60,80],[160,80],[260,80],[360,80],[60,180],[160,180],[260,180],[360,180],[110,260],[210,260],[310,260]], edges: [[0,4],[1,5],[2,6],[3,7],[4,8],[5,8],[5,9],[6,9],[6,10],[7,10]] },
    4: { nodes: [[200,60],[100,140],[200,140],[300,140],[60,220],[140,220],[200,220],[260,220],[340,220]], edges: [[0,1],[0,2],[0,3],[1,4],[1,5],[2,5],[2,6],[2,7],[3,7],[3,8]] },
    5: { nodes: [[200,60],[100,160],[300,160],[200,260],[80,300],[200,340],[320,300]], edges: [[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[3,6]] },
    6: { nodes: [[200,50],[80,150],[200,150],[320,150],[60,250],[170,250],[280,250],[360,250]], edges: [[0,1],[0,2],[0,3],[1,4],[2,5],[2,6],[3,7],[4,5],[5,6],[6,7]] },
    7: { nodes: [[120,80],[280,80],[200,160],[80,240],[200,240],[320,240],[200,320]], edges: [[0,2],[1,2],[2,3],[2,4],[2,5],[3,6],[4,6],[5,6]] },
    8: { nodes: [[60,180],[160,100],[160,180],[160,260],[280,100],[280,180],[280,260],[380,180]], edges: [[0,2],[2,1],[2,3],[1,4],[2,5],[3,6],[4,7],[5,7],[6,7]] },
  }

  const c = configs[id] ?? configs[1]

  return (
    <svg
      viewBox="0 0 440 380"
      style={{ width: '100%', maxWidth: '440px', height: 'auto', opacity: 0.55 }}
      aria-label={`Template ${id} wireframe preview`}
    >
      {c.edges.map(([a, b], i) => (
        <line
          key={i}
          x1={c.nodes[a][0]} y1={c.nodes[a][1]}
          x2={c.nodes[b][0]} y2={c.nodes[b][1]}
          stroke="#A67C3D" strokeWidth="0.75"
          strokeDasharray="3 3"
        />
      ))}
      {c.nodes.map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="7" fill="rgba(14,34,56,0.9)" stroke="#C9D6E3" strokeWidth="1" />
          {i === 0 && <circle cx={cx} cy={cy} r="3" fill="#A67C3D" />}
        </g>
      ))}
    </svg>
  )
}
