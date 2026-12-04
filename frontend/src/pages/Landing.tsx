/**
 * Landing.tsx — Unified Schematic Landing Page & Continuous 3D Narrative Flow
 * ───────────────────────────────────────────────────────────────────────────
 * Six continuous scenes over one persistent lazy-loaded 3D world:
 *  1. Hero — Converging core extruding into first nodes + plain-English value
 *  2. The Problem — Flat 2D plane cracks and lifts into 3D space
 *  3. How It Works — 4 beats from words to flow to shareable card
 *  4. Break It — Interactive fault ripple & automatic backup takeover
 *  5. Templates — Morphing between Pipeline, Hub & Spoke, Ring, and Tree
 *  6. CTA — Collapse back into glowing core behind Start CTA & Footer
 */

import { lazy, Suspense, useRef, useState, useEffect } from 'react'
import Nav from '../components/Nav'
import Loader from '../components/Loader'
import EngineHUD from '../components/EngineHUD'
import ProblemSection from '../components/ProblemSection'
import HowItWorks from '../components/HowItWorks'
import BreakItSection from '../components/BreakItSection'
import AuthCTASection from '../components/AuthCTASection'
import FooterSection from '../components/FooterSection'
import useReducedMotion from '../hooks/useReducedMotion'
import { useUIStore } from '../stores/uiStore'
import type { WorldHandle } from '../three/World'

const World = lazy(() => import('../three/World'))
const TemplateGallery = lazy(() => import('../components/TemplateGallery'))

function TemplateGallerySkeleton() {
  return (
    <section
      id="templates"
      aria-label="Parametric 3D Topologies Gallery"
      className="bg-transparent border-t border-chalk-line/15 py-24 md:py-32 text-blueprint-paper"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="h-[680px] rounded-sm border border-chalk-line/15 bg-blueprint-ink/60 animate-pulse" />
      </div>
    </section>
  )
}

export default function Landing() {
  const worldRef = useRef<WorldHandle>(null)
  const [loaded, setLoaded] = useState(false)
  const [canvasReady, setCanvasReady] = useState(false)
  const reducedMotion = useReducedMotion()
  const setIntroActive = useUIStore((s) => s.setIntroActive)

  useEffect(() => {
    setIntroActive(!loaded)
  }, [loaded, setIntroActive])

  return (
    <div className="bg-[#060E18] text-blueprint-paper min-h-screen overflow-x-clip selection:bg-brass/30 selection:text-blueprint-paper">
      {/* ─── 0. Cinematic Staged Loader ─── */}
      {!loaded && <Loader canvasReady={canvasReady} onDone={() => setLoaded(true)} />}

      {/* ─── 1. Nav: Global brand bar, sound controller, and anchor links ─── */}
      <Nav hideSoundToggle={!loaded} />

      {/* ─── Persistent 3D World Canvas Fixed Across Entire Page (lazy-loaded) ─── */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          opacity: loaded || reducedMotion ? 1 : 0,
          transition: 'opacity 1200ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <Suspense fallback={null}>
          <World ref={worldRef} onReady={() => setCanvasReady(true)} />
        </Suspense>
        {/* Vignette overlay */}
        <div className="absolute inset-0 pointer-events-none hero-vignette" />
      </div>

      {/* ─── 2. Six Continuous Sections Above Fixed 3D Canvas ─── */}
      <main id="main-content" className="relative z-20 bg-transparent">
        {/* Scene 1: Hero */}
        <EngineHUD />

        {/* Scene 2: The Problem */}
        <ProblemSection />

        {/* Scene 3: How It Works */}
        <HowItWorks />

        {/* Scene 4: Break It */}
        <BreakItSection />

        {/* Scene 5: Templates (lazy-loaded below the fold with fixed-height skeleton) */}
        <Suspense fallback={<TemplateGallerySkeleton />}>
          <TemplateGallery />
        </Suspense>

        {/* Scene 6: CTA */}
        <AuthCTASection />
      </main>

      {/* Footer */}
      <FooterSection />
    </div>
  )
}
