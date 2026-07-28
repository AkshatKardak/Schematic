import { useRef, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import CockpitHero from '../components/CockpitHero'
import FeatureTrio from '../components/FeatureTrio'
import TemplateGallery from '../components/TemplateGallery'
import PricingSection from '../components/PricingSection'
import Footer from '../components/Footer'
import Nav from '../components/Nav'
import Loader from '../components/Loader'

export default function Landing() {
  const navigate    = useNavigate()
  const [loaded,    setLoaded] = useState(false)

  const reducedMotion =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false

  return (
    <div className="bg-blueprint-ink text-blueprint-paper overflow-x-hidden">

      {/* ━━━ CINEMATIC LOADER */}
      {!reducedMotion && !loaded && (
        <Loader onDone={() => setLoaded(true)} />
      )}

      {/* ━━━ NAV */}
      <Nav />

      {/* ━━━ COCKPIT HERO + SCROLL STORY (500vh) */}
      {/* Shown once loader exits */}
      <div
        style={{
          opacity:    loaded || reducedMotion ? 1 : 0,
          transition: 'opacity 800ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <CockpitHero loaded={loaded || reducedMotion} />
      </div>

      {/* ━━━ MARQUEE TICKER */}
      <MarqueeTicker />

      {/* ━━━ FEATURE TRIO */}
      <FeatureTrio />

      {/* ━━━ TEMPLATE GALLERY */}
      <TemplateGallery />

      {/* ━━━ PRICING */}
      <PricingSection />

      {/* ━━━ FINAL CTA */}
      <FinalCTA navigate={navigate} />

      {/* ━━━ FOOTER */}
      <Footer />
    </div>
  )
}

/* ─── Marquee */
const TICKER = ['Scroll Storytelling','Cinematic Pacing','3D Node Graphs','Scroll Assembly','Pipeline Explainers','Blueprint Aesthetic','Zero Code','Share a Link']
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
          opacity: vis ? 1 : 0,
          transform: vis ? 'translateY(0)' : 'translateY(24px)',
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
