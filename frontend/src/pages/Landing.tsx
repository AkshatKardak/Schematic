import { useRef, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import HeroCanvas from '../components/HeroCanvas'
import StorySection from '../components/StorySection'
import FeatureTrio from '../components/FeatureTrio'
import TemplateGallery from '../components/TemplateGallery'
import PricingSection from '../components/PricingSection'
import Footer from '../components/Footer'
import Nav from '../components/Nav'
import Loader from '../components/Loader'

export default function Landing() {
  const navigate      = useNavigate()
  const [loaded,      setLoaded]      = useState(false)
  const [assembled,   setAssembled]   = useState(false)
  const [showTapHint, setShowTapHint] = useState(false)
  const didFireRef    = useRef(false)

  const reducedMotion =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false

  // ── First scroll → assemble canvas nodes
  useEffect(() => {
    if (reducedMotion) { setAssembled(true); return }
    const fire = () => {
      if (didFireRef.current) return
      if (window.scrollY > 10) {
        didFireRef.current = true
        setAssembled(true)
        setShowTapHint(false)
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

  // ── Show "Tap to explore" gyro hint after loader on mobile
  useEffect(() => {
    if (!loaded || reducedMotion) return
    // Only on touch devices
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0
    if (isTouch) {
      const t = setTimeout(() => setShowTapHint(true), 600)
      return () => clearTimeout(t)
    }
  }, [loaded, reducedMotion])

  return (
    <div className="bg-blueprint-ink text-blueprint-paper overflow-x-hidden">

      {/* ━━━ CINEMATIC LOADER */}
      {!reducedMotion && !loaded && (
        <Loader onDone={() => setLoaded(true)} />
      )}

      {/* ━━━ NAV */}
      <Nav />

      {/* ━━━ HERO */}
      <section
        className="relative min-h-screen flex flex-col items-center justify-center"
        style={{
          opacity:    loaded || reducedMotion ? 1 : 0,
          transition: 'opacity 800ms 200ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* Full-bleed R3F canvas with mouse + gyro parallax */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <HeroCanvas assembled={assembled} reducedMotion={reducedMotion} />
        </div>

        {/* Vignette */}
        <div className="absolute inset-0 pointer-events-none hero-vignette" aria-hidden="true" />

        {/* Hero text */}
        <div className="relative z-10 text-center max-w-4xl px-8 pt-20">
          <p
            className="section-label mb-6"
            style={{
              opacity:    loaded || reducedMotion ? 1 : 0,
              transition: 'opacity 600ms 400ms',
            }}
          >
            Product Explainer Engine
          </p>

          <h1
            className="font-display font-bold uppercase text-blueprint-paper"
            style={{
              fontSize: 'clamp(3rem, 8vw, 6rem)',
              lineHeight: 1.0,
              letterSpacing: '-0.02em',
              opacity:    loaded || reducedMotion ? 1 : 0,
              transform:  loaded || reducedMotion ? 'translateY(0)' : 'translateY(24px)',
              transition: 'opacity 900ms 600ms cubic-bezier(0.16,1,0.3,1), transform 900ms 600ms cubic-bezier(0.16,1,0.3,1)',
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
              opacity:    loaded || reducedMotion ? 1 : 0,
              transition: 'opacity 600ms 1200ms',
            }}
          >
            Start Building →
          </button>

          {/* Scroll-to-assemble hint */}
          {!assembled && !reducedMotion && loaded && (
            <p className="font-mono text-xs text-chalk-line/30 uppercase tracking-widest mt-10 animate-pulse">
              Scroll to assemble
            </p>
          )}
        </div>

        {/* Mobile — Tap to explore gyro hint (Sazabi-style) */}
        {showTapHint && (
          <div
            className="absolute bottom-20 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
            style={{
              opacity: 1,
              animation: 'fadeIn 600ms cubic-bezier(0.16,1,0.3,1) both',
            }}
          >
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14" stroke="rgba(166,124,61,0.35)" strokeWidth="1" />
              <circle cx="16" cy="16" r="14" stroke="rgba(166,124,61,0.15)" strokeWidth="6" />
              <circle cx="16" cy="16" r="4"  fill="rgba(166,124,61,0.6)" />
            </svg>
            <p
              className="font-mono text-xs uppercase tracking-widest"
              style={{ color: 'rgba(201,214,227,0.35)', letterSpacing: '0.2em' }}
            >
              Tilt to explore
            </p>
          </div>
        )}

        {/* Scroll caret */}
        <div
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
          style={{
            opacity:    loaded || reducedMotion ? 1 : 0,
            transition: 'opacity 600ms 1400ms',
          }}
          aria-hidden="true"
        >
          <p className="font-mono text-xs text-chalk-line/30 uppercase tracking-widest">Scroll</p>
          <svg width="16" height="28" viewBox="0 0 16 28" fill="none" className="animate-bounce">
            <line x1="8" y1="0" x2="8" y2="20" stroke="rgba(201,214,227,0.3)" strokeWidth="1" />
            <polyline points="4,16 8,22 12,16" fill="none" stroke="rgba(201,214,227,0.3)" strokeWidth="1" />
          </svg>
        </div>
      </section>

      {/* ━━━ MARQUEE TICKER */}
      <MarqueeTicker />

      {/* ━━━ STORY */}
      <StorySection />

      {/* ━━━ FEATURES */}
      <FeatureTrio />

      {/* ━━━ TEMPLATES */}
      <TemplateGallery />

      {/* ━━━ PRICING */}
      <PricingSection />

      {/* ━━━ FINAL CTA */}
      <FinalCTA navigate={navigate} />

      {/* ━━━ FOOTER */}
      <Footer />

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px) translateX(-50%); }
          to   { opacity: 1; transform: translateY(0) translateX(-50%); }
        }
      `}</style>
    </div>
  )
}

/* ─── Marquee */
const TICKER = ['Scroll Storytelling','Cinematic Pacing','3D Node Graphs','Scroll Assembly','Pipeline Explainers','Immersive Walkthroughs','Blueprint Aesthetic','Zero Code','Share a Link']
function MarqueeTicker() {
  const items = [...TICKER, ...TICKER]
  return (
    <div className="border-y border-chalk-line/10 py-4 overflow-hidden bg-blueprint-ink" aria-hidden="true">
      <div style={{ display: 'flex', gap: '3rem', width: 'max-content', animation: 'marquee 28s linear infinite' }}>
        {items.map((item, i) => (
          <span key={i} className="flex items-center gap-3 whitespace-nowrap">
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#A67C3D', flexShrink: 0 }} />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.6875rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'rgba(201,214,227,0.45)' }}>{item}</span>
          </span>
        ))}
      </div>
      <style>{`@keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
    </div>
  )
}

/* ─── Final CTA */
function FinalCTA({ navigate }: { navigate: (path: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVis(true) }, { threshold: 0.2 })
    obs.observe(el); return () => obs.disconnect()
  }, [])
  return (
    <section ref={ref} className="bg-blueprint-ink border-t border-chalk-line/10 py-32 md:py-48 px-6 text-center">
      <p className="section-label mb-8" style={{ opacity: vis ? 1 : 0, transition: 'opacity 600ms' }}>Get Started</p>
      <h2
        className="font-display font-bold uppercase text-blueprint-paper mx-auto mb-12"
        style={{
          fontSize: 'clamp(2.5rem, 6vw, 5rem)', lineHeight: 1.0, letterSpacing: '-0.025em', maxWidth: '800px',
          opacity:    vis ? 1 : 0,
          transform:  vis ? 'translateY(0)' : 'translateY(24px)',
          transition: 'opacity 800ms 100ms cubic-bezier(0.16,1,0.3,1), transform 800ms 100ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        Explain your product<br />
        <span className="text-brass">the way it deserves.</span>
      </h2>
      <div style={{ opacity: vis ? 1 : 0, transform: vis ? 'translateY(0)' : 'translateY(16px)', transition: 'opacity 700ms 300ms cubic-bezier(0.16,1,0.3,1), transform 700ms 300ms cubic-bezier(0.16,1,0.3,1)', display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button onClick={() => navigate('/register')} className="btn-brass">Create Your First Scene</button>
        <button onClick={() => navigate('/login')} className="btn-ghost">Sign In</button>
      </div>
    </section>
  )
}
