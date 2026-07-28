import { useRef, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import HeroCanvas from '../components/HeroCanvas'
import ProblemSection from '../components/ProblemSection'
import HowItWorks from '../components/HowItWorks'
import TemplateGallery from '../components/TemplateGallery'
import PricingSection from '../components/PricingSection'
import Footer from '../components/Footer'
import Nav from '../components/Nav'

export default function Landing() {
  const navigate    = useNavigate()
  const [loaded,    setLoaded]    = useState(false)
  const [assembled, setAssembled] = useState(false)
  const didFireRef  = useRef(false)

  const reducedMotion =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false

  // ── Loader: 2.2 s cinematic reveal
  useEffect(() => {
    if (reducedMotion) { setLoaded(true); setAssembled(true); return }
    const t = setTimeout(() => setLoaded(true), 2200)
    return () => clearTimeout(t)
  }, [reducedMotion])

  // ── First scroll triggers canvas assembly
  useEffect(() => {
    if (reducedMotion) return
    const fire = () => {
      if (didFireRef.current) return
      if (window.scrollY > 10) {
        didFireRef.current = true
        setAssembled(true)
        window.removeEventListener('scroll',    fire)
        window.removeEventListener('wheel',     fire)
        window.removeEventListener('touchmove', fire)
      }
    }
    window.addEventListener('scroll',    fire, { passive: true })
    window.addEventListener('wheel',     fire, { passive: true })
    window.addEventListener('touchmove', fire, { passive: true })
    return () => {
      window.removeEventListener('scroll',    fire)
      window.removeEventListener('wheel',     fire)
      window.removeEventListener('touchmove', fire)
    }
  }, [reducedMotion])

  return (
    <div className="bg-blueprint-ink text-blueprint-paper overflow-x-hidden">

      {/* ━━━ CINEMATIC LOADER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: '#0E2238',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: '2rem',
            transition: 'opacity 700ms cubic-bezier(0.16,1,0.3,1), visibility 700ms',
            opacity:    loaded ? 0 : 1,
            visibility: loaded ? 'hidden' : 'visible',
            pointerEvents: loaded ? 'none' : 'auto',
          }}
        >
          {/* Wordmark */}
          <div style={{ overflow: 'hidden' }}>
            <p
              style={{
                fontFamily: "'Space Grotesk', system-ui, sans-serif",
                fontWeight: 700, fontSize: '1.125rem',
                letterSpacing: '0.25em', textTransform: 'uppercase',
                color: '#F4F2EC',
                transform: loaded ? 'translateY(0)' : 'translateY(0)',
                transition: 'transform 800ms cubic-bezier(0.16,1,0.3,1)',
              }}
            >
              <span style={{ color: '#A67C3D' }}>SCH</span>EMATIC
            </p>
          </div>

          {/* Progress bar */}
          <div style={{ width: '120px', height: '1px', background: 'rgba(201,214,227,0.15)', position: 'relative', overflow: 'hidden' }}>
            <div
              style={{
                position: 'absolute', inset: '0 auto 0 0',
                background: '#A67C3D',
                width: loaded ? '100%' : '0%',
                transition: 'width 1800ms cubic-bezier(0.25,0.46,0.45,0.94)',
              }}
            />
          </div>

          {/* Scroll hint */}
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.625rem', letterSpacing: '0.2em',
              textTransform: 'uppercase', color: 'rgba(201,214,227,0.35)',
            }}
          >
            Initialising scene
          </p>
        </div>
      )}

      {/* ━━━ NAV ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <Nav />

      {/* ━━━ HERO ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section
        className="relative min-h-screen flex flex-col items-center justify-center"
        style={{ opacity: loaded ? 1 : 0, transition: 'opacity 800ms 300ms cubic-bezier(0.16,1,0.3,1)' }}
      >
        {/* Full-bleed R3F canvas */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <HeroCanvas assembled={assembled} reducedMotion={reducedMotion} />
        </div>

        {/* Vignette */}
        <div
          className="absolute inset-0 pointer-events-none hero-vignette"
          aria-hidden="true"
        />

        {/* Hero text */}
        <div className="relative z-10 text-center max-w-4xl px-8 pt-20">
          <p
            className="section-label mb-6"
            style={{ animationDelay: '2400ms', opacity: loaded ? 1 : 0, transition: 'opacity 600ms 2400ms' }}
          >
            Product Explainer Engine
          </p>

          <h1
            className="font-display font-bold uppercase text-blueprint-paper"
            style={{
              fontSize: 'clamp(3rem, 8vw, 6rem)',
              lineHeight: '1.0',
              letterSpacing: '-0.02em',
              opacity:    loaded ? 1 : 0,
              transform:  loaded ? 'translateY(0)' : 'translateY(24px)',
              transition: 'opacity 900ms 2600ms cubic-bezier(0.16,1,0.3,1), transform 900ms 2600ms cubic-bezier(0.16,1,0.3,1)',
            }}
          >
            Your Product<br />
            <span className="text-brass">Is a System.</span><br />
            Show People<br />
            How It Works.
          </h1>

          <button
            onClick={() => navigate('/register')}
            className="btn-brass mt-12"
            style={{
              opacity:    loaded ? 1 : 0,
              transition: 'opacity 600ms 3200ms',
            }}
          >
            Start Building →
          </button>

          {!assembled && !reducedMotion && loaded && (
            <p className="font-mono text-xs text-chalk-line/30 uppercase tracking-widest mt-10 animate-pulse">
              Scroll to assemble
            </p>
          )}
        </div>

        {/* Scroll caret */}
        <div
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
          style={{ opacity: loaded ? 1 : 0, transition: 'opacity 600ms 3400ms' }}
          aria-hidden="true"
        >
          <p className="font-mono text-xs text-chalk-line/30 uppercase tracking-widest">Scroll</p>
          <ScrollCaret />
        </div>
      </section>

      {/* ━━━ MARQUEE TICKER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <MarqueeTicker />

      {/* ━━━ PROBLEM SECTION ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <ProblemSection />

      {/* ━━━ HOW IT WORKS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <HowItWorks />

      {/* ━━━ FEATURE TRIO (Sazabi-style stat blocks) ━━━━━━━━━━━━━━━━━━━━━ */}
      <FeatureTrio />

      {/* ━━━ TEMPLATE GALLERY ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <TemplateGallery />

      {/* ━━━ MANIFESTO BLOCK ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <ManifestoBlock />

      {/* ━━━ PRICING ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <PricingSection />

      {/* ━━━ FINAL CTA ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <FinalCTA navigate={navigate} />

      {/* ━━━ FOOTER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <Footer />
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Scroll caret — animated downward arrow line
───────────────────────────────────────────────────────────────────────── */
function ScrollCaret() {
  return (
    <svg width="16" height="28" viewBox="0 0 16 28" fill="none" className="animate-bounce">
      <line x1="8" y1="0" x2="8" y2="20" stroke="rgba(201,214,227,0.3)" strokeWidth="1" />
      <polyline points="4,16 8,22 12,16" fill="none" stroke="rgba(201,214,227,0.3)" strokeWidth="1" />
    </svg>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Marquee ticker — continuous scrolling tag strip (Sazabi-style)
───────────────────────────────────────────────────────────────────────── */
const TICKER_ITEMS = [
  'Scroll Storytelling',
  'Cinematic Pacing',
  '3D Node Graphs',
  'Scroll Assembly',
  'Pipeline Explainers',
  'Immersive Walkthroughs',
  'Blueprint Aesthetic',
  'Zero Code',
  'Share a Link',
]

function MarqueeTicker() {
  // duplicate for seamless loop
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS]

  return (
    <div
      className="border-y border-chalk-line/10 py-4 overflow-hidden bg-blueprint-ink"
      aria-hidden="true"
    >
      <div
        style={{
          display: 'flex', gap: '3rem',
          width: 'max-content',
          animation: 'marquee 28s linear infinite',
        }}
      >
        {items.map((item, i) => (
          <span key={i} className="flex items-center gap-3 whitespace-nowrap">
            <span
              style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#A67C3D', flexShrink: 0 }}
            />
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.6875rem',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color: 'rgba(201,214,227,0.45)',
              }}
            >
              {item}
            </span>
          </span>
        ))}
      </div>

      {/* Marquee keyframe */}
      <style>{`
        @keyframes marquee {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Feature trio — 3 large stat / feature blocks with stagger reveal
   Inspired by Sazabi's "Code Search / Dynamic Visualizations / Perfect Memory"
───────────────────────────────────────────────────────────────────────── */
const FEATURES = [
  {
    num: 'FEATURE 01',
    title: 'Describe in Plain Language',
    body: 'No diagram tools. No syntax. Write your system as plain-language stages and let the engine do the rest.',
  },
  {
    num: 'FEATURE 02',
    title: 'Dynamic 3D Topology',
    body: "Don't get lost in 2D boxes. Schematic generates an immersive 3D node graph — exactly what your system needs, nothing more.",
  },
  {
    num: 'FEATURE 03',
    title: 'Publish & Share Instantly',
    body: 'One link. One iframe. Your audience navigates the system themselves — scroll, click, explore.',
  },
]

function FeatureTrio() {
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const [visible, setVisible] = useState<boolean[]>([false, false, false])

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const i = Number((e.target as HTMLElement).dataset.fi)
          if (e.isIntersecting) setVisible((v) => { const n = [...v]; n[i] = true; return n })
        })
      },
      { threshold: 0.2 }
    )
    refs.current.forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [])

  return (
    <section className="bg-blueprint-ink border-t border-chalk-line/10 py-24 md:py-36 px-6 md:px-16 lg:px-32">
      <p className="section-label mb-10">Features</p>
      <h2
        className="font-display font-bold uppercase text-blueprint-paper mb-20"
        style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', lineHeight: 1.1, letterSpacing: '-0.01em' }}
      >
        Ready for action.
      </h2>

      <div className="flex flex-col divide-y divide-chalk-line/10">
        {FEATURES.map(({ num, title, body }, i) => (
          <div
            key={num}
            ref={(el) => { refs.current[i] = el }}
            data-fi={i}
            style={{
              opacity:    visible[i] ? 1 : 0,
              transform:  visible[i] ? 'translateX(0)' : 'translateX(-32px)',
              transition: `opacity 700ms ${i * 120}ms cubic-bezier(0.16,1,0.3,1),
                           transform 700ms ${i * 120}ms cubic-bezier(0.16,1,0.3,1)`,
            }}
            className="group flex flex-col md:flex-row md:items-start gap-6 md:gap-16 py-10 cursor-default"
          >
            {/* Number */}
            <p
              className="font-mono text-xs text-chalk-line/30 uppercase tracking-widest flex-shrink-0 md:w-28 pt-1"
            >
              {num}
            </p>

            {/* Title + body */}
            <div className="flex-1">
              <h3
                className="font-display font-bold text-blueprint-paper uppercase mb-3 group-hover:text-brass transition-colors duration-300"
                style={{ fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)', letterSpacing: '-0.01em' }}
              >
                {title}
              </h3>
              <p className="body-dark max-w-lg">{body}</p>
            </div>

            {/* Arrow — right side */}
            <div
              className="hidden md:flex items-center self-center text-chalk-line/20 group-hover:text-brass transition-all duration-300 group-hover:translate-x-1"
            >
              <span className="font-mono text-sm">→</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Manifesto block — full-width dark statement section
   Inspired by Sazabi's MANIFESTO section with numbered philosophy items
───────────────────────────────────────────────────────────────────────── */
const MANIFESTO_ITEMS = [
  {
    n: '01',
    heading: 'One idea per viewport.',
    body: 'Cognitive load never exceeds one new concept per scroll step. Dense sections are wrong. Space is a design element.',
  },
  {
    n: '02',
    heading: 'The product is the demo.',
    body: 'This website is the first Schematic explainer. Every scroll increment reveals exactly one concept — never two.',
  },
  {
    n: '03',
    heading: 'Interaction rhythm matters.',
    body: 'Hover → subtle response. Scroll → environmental shift. Click → committed action. Every motion earns its place.',
  },
]

function ManifestoBlock() {
  const sectionRef = useRef<HTMLDivElement>(null)
  const [vis, setVis] = useState(false)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVis(true) }, { threshold: 0.1 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="bg-blueprint-paper py-24 md:py-36 px-6 md:px-16 lg:px-32"
    >
      {/* Big label */}
      <div
        className="flex items-center gap-6 mb-16"
        style={{
          opacity:    vis ? 1 : 0,
          transform:  vis ? 'translateY(0)' : 'translateY(20px)',
          transition: 'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <p
          className="font-mono uppercase tracking-widest"
          style={{ fontSize: '0.6875rem', color: '#6C7785', letterSpacing: '0.18em' }}
        >
          Manifesto
        </p>
        <span className="flex-1 h-px bg-graphite-text/10" />
      </div>

      <h2
        className="font-display font-bold uppercase text-graphite-text mb-20"
        style={{
          fontSize: 'clamp(2.25rem, 5vw, 4rem)',
          lineHeight: 1.05,
          letterSpacing: '-0.02em',
          opacity:    vis ? 1 : 0,
          transform:  vis ? 'translateY(0)' : 'translateY(24px)',
          transition: 'opacity 800ms 100ms cubic-bezier(0.16,1,0.3,1), transform 800ms 100ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        Schematic is more<br />
        than a tool —<br />
        <span style={{ color: '#A67C3D' }}>it's a philosophy.</span>
      </h2>

      {/* Philosophy items */}
      <div className="grid md:grid-cols-3 gap-12">
        {MANIFESTO_ITEMS.map(({ n, heading, body }, i) => (
          <div
            key={n}
            style={{
              opacity:    vis ? 1 : 0,
              transform:  vis ? 'translateY(0)' : 'translateY(20px)',
              transition: `opacity 700ms ${200 + i * 120}ms cubic-bezier(0.16,1,0.3,1),
                           transform 700ms ${200 + i * 120}ms cubic-bezier(0.16,1,0.3,1)`,
            }}
          >
            <p
              className="font-mono uppercase mb-4"
              style={{ fontSize: '0.6875rem', letterSpacing: '0.18em', color: '#A67C3D' }}
            >
              {n}
            </p>
            <div className="h-px bg-graphite-text/15 mb-6" />
            <h3
              className="font-display font-bold text-graphite-text uppercase mb-3"
              style={{ fontSize: '1.125rem', letterSpacing: '-0.01em' }}
            >
              {heading}
            </h3>
            <p
              className="font-body text-graphite-muted text-sm leading-relaxed"
            >
              {body}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Final CTA — full-bleed dark closing section
───────────────────────────────────────────────────────────────────────── */
function FinalCTA({ navigate }: { navigate: (path: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [vis, setVis] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVis(true) }, { threshold: 0.2 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <section
      ref={ref}
      className="bg-blueprint-ink border-t border-chalk-line/10 py-32 md:py-48 px-6 text-center"
    >
      <p
        className="section-label mb-8"
        style={{
          opacity:    vis ? 1 : 0,
          transition: 'opacity 600ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        Get Started
      </p>

      <h2
        className="font-display font-bold uppercase text-blueprint-paper mx-auto mb-12"
        style={{
          fontSize: 'clamp(2.5rem, 6vw, 5rem)',
          lineHeight: 1.0,
          letterSpacing: '-0.025em',
          maxWidth: '800px',
          opacity:    vis ? 1 : 0,
          transform:  vis ? 'translateY(0)' : 'translateY(24px)',
          transition: 'opacity 800ms 100ms cubic-bezier(0.16,1,0.3,1), transform 800ms 100ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        Explain your product<br />
        <span className="text-brass">the way it deserves.</span>
      </h2>

      <div
        style={{
          opacity:    vis ? 1 : 0,
          transform:  vis ? 'translateY(0)' : 'translateY(16px)',
          transition: 'opacity 700ms 300ms cubic-bezier(0.16,1,0.3,1), transform 700ms 300ms cubic-bezier(0.16,1,0.3,1)',
          display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap',
        }}
      >
        <button onClick={() => navigate('/register')} className="btn-brass">
          Create Your First Scene
        </button>
        <button onClick={() => navigate('/login')} className="btn-ghost">
          Sign In
        </button>
      </div>
    </section>
  )
}
