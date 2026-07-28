// Section 5 — Template Gallery
import { useState } from 'react'
import { Suspense } from 'react'
import Spinner from './Spinner'

const TEMPLATES = [
  { id: 1,  name: 'Cloud Architecture',  tag: 'Infrastructure' },
  { id: 2,  name: 'Manufacturing',        tag: 'Industrial' },
  { id: 3,  name: 'Warehouse',            tag: 'Logistics' },
  { id: 4,  name: 'Energy Grid',          tag: 'Utilities' },
  { id: 5,  name: 'Healthcare',           tag: 'Medical' },
  { id: 6,  name: 'Cybersecurity',        tag: 'Security' },
  { id: 7,  name: 'Robotics',             tag: 'Automation' },
  { id: 8,  name: 'API Pipeline',         tag: 'Software' },
]

export default function TemplateGallery() {
  const [active, setActive] = useState(0)

  const prev = () => setActive((i) => (i - 1 + TEMPLATES.length) % TEMPLATES.length)
  const next = () => setActive((i) => (i + 1) % TEMPLATES.length)

  const tpl = TEMPLATES[active]

  return (
    <section
      id="templates"
      className="bg-blueprint-ink py-24 md:py-32 px-6 md:px-16 lg:px-32"
    >
      <p className="section-label mb-10">Templates</p>

      {/* Template name */}
      <div className="mb-2 animate-fade-in" key={tpl.id}>
        <p className="label-mono mb-2">{tpl.tag}</p>
        <h2 className="heading-section">{tpl.name}</h2>
      </div>

      {/* Canvas area */}
      <div className="relative mt-10 h-64 md:h-96 bg-steel-border/30 border border-chalk-line/10 rounded-sm overflow-hidden flex items-center justify-center">
        <Suspense fallback={<Spinner />}>
          {/* Placeholder: real R3F scenes per template would go here */}
          <TemplatePlaceholder name={tpl.name} />
        </Suspense>

        {/* Prev/Next arrows — desktop */}
        <button
          onClick={prev}
          aria-label="Previous template"
          className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 items-center justify-center border border-chalk-line/20 text-chalk-line/60 hover:text-chalk-line hover:border-chalk-line/50 transition-all duration-200 rounded-sm"
        >
          ←
        </button>
        <button
          onClick={next}
          aria-label="Next template"
          className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 items-center justify-center border border-chalk-line/20 text-chalk-line/60 hover:text-chalk-line hover:border-chalk-line/50 transition-all duration-200 rounded-sm"
        >
          →
        </button>
      </div>

      {/* Dot nav */}
      <div
        role="tablist"
        aria-label="Template selector"
        className="flex items-center justify-center gap-3 mt-8"
      >
        {TEMPLATES.map((t, i) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={i === active}
            aria-label={t.name}
            onClick={() => setActive(i)}
            className={`dot-nav-item ${i === active ? 'active' : ''}`}
          />
        ))}
      </div>
    </section>
  )
}

function TemplatePlaceholder({ name }: { name: string }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      {/* Simple SVG wireframe nodes — static placeholder */}
      <svg width="200" height="120" viewBox="0 0 200 120" className="opacity-40">
        <circle cx="20"  cy="60"  r="5" fill="none" stroke="#C9D6E3" strokeWidth="1" />
        <circle cx="80"  cy="20"  r="5" fill="none" stroke="#C9D6E3" strokeWidth="1" />
        <circle cx="80"  cy="100" r="5" fill="none" stroke="#C9D6E3" strokeWidth="1" />
        <circle cx="140" cy="60"  r="5" fill="none" stroke="#A67C3D" strokeWidth="1.5" />
        <circle cx="180" cy="30"  r="5" fill="none" stroke="#C9D6E3" strokeWidth="1" />
        <circle cx="180" cy="90"  r="5" fill="none" stroke="#C9D6E3" strokeWidth="1" />
        <line x1="25"  y1="60"  x2="75"  y2="22"  stroke="#C9D6E3" strokeWidth="0.5" strokeDasharray="3 3" />
        <line x1="25"  y1="60"  x2="75"  y2="98"  stroke="#C9D6E3" strokeWidth="0.5" strokeDasharray="3 3" />
        <line x1="85"  y1="22"  x2="135" y2="60"  stroke="#A67C3D" strokeWidth="1" />
        <line x1="85"  y1="98"  x2="135" y2="62"  stroke="#A67C3D" strokeWidth="1" />
        <line x1="145" y1="58"  x2="175" y2="32"  stroke="#C9D6E3" strokeWidth="0.5" strokeDasharray="3 3" />
        <line x1="145" y1="62"  x2="175" y2="88"  stroke="#C9D6E3" strokeWidth="0.5" strokeDasharray="3 3" />
      </svg>
      <p className="font-mono text-xs text-chalk-line/40 uppercase tracking-widest">{name}</p>
    </div>
  )
}
