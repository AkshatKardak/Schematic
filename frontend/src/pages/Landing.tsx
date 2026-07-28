import { useRef, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import HeroCanvas from '../components/HeroCanvas'
import TemplatePreview from '../components/TemplatePreview'
import type { TemplateType } from '../lib/types'

const TEMPLATES: TemplateType[] = ['linear_pipeline','hub_spoke','warehouse_grid','branching']

const STEPS = [
  { num: '01', label: 'Describe', body: 'Write your process as a sequence of plain-language stages. No diagramming tool required.' },
  { num: '02', label: 'Generate', body: 'Pick a flow template. The engine maps your stages onto a live 3D schematic, ready to publish.' },
  { num: '03', label: 'Publish', body: 'Share a link or embed an iframe. Viewers navigate your explainer with scroll or arrow-keys.' },
]

export default function Landing() {
  const navigate = useNavigate()
  const [assembled, setAssembled]       = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('linear_pipeline')
  const didFireRef = useRef(false)

  // Detect prefers-reduced-motion once on mount
  const reducedMotion = typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false

  useEffect(() => {
    // If reduced motion, skip animation entirely — render final state immediately
    if (reducedMotion) { setAssembled(true); return }

    const onScroll = () => {
      if (didFireRef.current) return
      if (window.scrollY > 10) {
        didFireRef.current = true
        setAssembled(true)
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('wheel', onScroll)
        window.removeEventListener('touchmove', onScroll)
      }
    }

    window.addEventListener('scroll',    onScroll, { passive: true })
    window.addEventListener('wheel',     onScroll, { passive: true })
    window.addEventListener('touchmove', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll',    onScroll)
      window.removeEventListener('wheel',     onScroll)
      window.removeEventListener('touchmove', onScroll)
    }
  }, [reducedMotion])

  return (
    <div className="bg-blueprint-ink text-blueprint-paper">

      {/* ── NAV ── */}
      <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-8 py-4 border-b border-steel-border bg-blueprint-ink/90 backdrop-blur-sm">
        <span className="font-display text-lg font-semibold tracking-tight">
          <span className="text-brass">SCH</span>EMATIC
        </span>
        <div className="flex items-center gap-6">
          {/* Plain text link — not a competing button */}
          <button
            onClick={() => navigate('/login')}
            className="font-mono text-xs uppercase tracking-widest text-graphite-muted hover:text-chalk-line transition-colors"
          >
            Sign In
          </button>
          <button
            onClick={() => navigate('/register')}
            className="font-mono text-xs uppercase tracking-widest px-4 py-2 bg-brass hover:bg-polished-brass text-blueprint-ink rounded transition-colors"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* ── HERO ── */}
      {/*
        Full-bleed R3F canvas as absolute background layer.
        Text sits on top via z-10. Canvas fills 100vw × 100vh.
      */}
      <section className="relative min-h-screen flex flex-col items-center justify-center">
        {/* Canvas: full-bleed background, pointer-events-none so scroll passes through */}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
          <HeroCanvas assembled={assembled} reducedMotion={reducedMotion} />
        </div>

        {/* Subtle dark vignette so text stays readable over bright nodes */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 60% 50% at 50% 50%, transparent 30%, rgba(10,14,23,0.55) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Text content */}
        <div className="relative z-10 text-center max-w-3xl px-8 pt-20">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-signal-cyan mb-4">
            Product Explainer Engine
          </p>
          <h1 className="font-display text-5xl md:text-7xl font-bold uppercase tracking-tight leading-none mb-6">
            Your Product<br />
            <span className="text-brass">Is a Flow.</span><br />
            Show It.
          </h1>
          <p className="font-body text-chalk-line text-lg max-w-xl mx-auto mb-10">
            Turn technical workflows into scroll-driven 3D explainers — no custom animation, no engineering effort.
          </p>
          {/* Single CTA */}
          <button
            onClick={() => navigate('/register')}
            className="font-mono text-sm uppercase tracking-widest px-8 py-3 bg-brass hover:bg-polished-brass text-blueprint-ink rounded transition-colors"
          >
            Start Building →
          </button>

          {/* Scroll hint — only shown before assembly fires */}
          {!assembled && !reducedMotion && (
            <p className="font-mono text-xs text-graphite-muted uppercase tracking-widest mt-10 animate-pulse">
              Scroll to assemble
            </p>
          )}
        </div>

        {/* Down-arrow scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-px h-10 bg-steel-border mx-auto" />
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-32 px-8 border-t border-steel-border">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-signal-cyan mb-2 text-center">Workflow</p>
        <h2 className="font-display text-4xl font-bold text-center uppercase tracking-tight mb-16">
          How It Works
        </h2>
        <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-12">
          {STEPS.map((step) => (
            <div key={step.num} className="border-t-2 border-brass pt-6">
              <p className="font-mono text-2xl font-bold text-brass mb-2">{step.num}</p>
              <h3 className="font-display text-xl font-semibold mb-3">{step.label}</h3>
              <p className="font-body text-chalk-line text-sm leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── TEMPLATE GALLERY ── */}
      <section className="py-32 px-8 border-t border-steel-border">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-signal-cyan mb-2 text-center">Templates</p>
        <h2 className="font-display text-4xl font-bold uppercase tracking-tight text-center mb-12">
          Four Flow Topologies
        </h2>
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 justify-center flex-wrap">
          {TEMPLATES.map((t) => (
            <div key={t} className="snap-start">
              <TemplatePreview
                type={t}
                selected={selectedTemplate === t}
                onClick={() => setSelectedTemplate(t)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* ── WHY IT MATTERS ── */}
      <section className="py-32 px-8 border-t border-steel-border bg-blueprint-paper text-graphite-text">
        <div className="max-w-2xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-signal-cyan mb-2">Context</p>
          <h2 className="font-display text-4xl font-bold uppercase tracking-tight mb-8">
            Technical products don't fit slides.
          </h2>
          <p className="font-body text-graphite-muted text-base leading-relaxed mb-6">
            When your product is a pipeline — data moving through stages, packages through a warehouse, signals through hardware — a screenshot tells nothing. Bullet lists are worse. Custom explainer video means weeks and a budget you don't have yet.
          </p>
          <p className="font-body text-graphite-muted text-base leading-relaxed">
            Schematic gives you a self-serve path from plain-language description to a shareable, scroll-navigable 3D explainer. Describe the flow. Pick the template topology that matches. Publish. Done.
          </p>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-32 px-8 border-t border-steel-border text-center">
        <div className="max-w-xl mx-auto">
          <h2 className="font-display text-4xl font-bold uppercase tracking-tight mb-8">
            Ready to explain your product?
          </h2>
          <button
            onClick={() => navigate('/register')}
            className="font-mono text-sm uppercase tracking-widest px-10 py-4 bg-brass hover:bg-polished-brass text-blueprint-ink rounded transition-colors"
          >
            Create Your First Scene
          </button>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-steel-border px-8 py-6 flex items-center justify-between">
        <span className="font-display text-sm font-semibold">
          <span className="text-brass">SCH</span>EMATIC
        </span>
        <p className="font-mono text-xs text-graphite-muted uppercase tracking-widest">
          Product Explainer Engine
        </p>
      </footer>
    </div>
  )
}
