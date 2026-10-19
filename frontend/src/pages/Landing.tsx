/**
 * Landing.tsx — Unified Schematic Landing Page & Continuous 3D Narrative Flow
 * ───────────────────────────────────────────────────────────────────────────
 * Required Section Order:
 *  1. Nav (keep) — brand bar, anchor navigation, and sound controller
 *  2. Hero — 3D SchematicEngine + EngineHUD chapter story + #engine-scroll-spacer
 *  3. The Problem — ProblemSection on blueprint-paper for immediate contrast
 *  4. How It Works — HowItWorks 4-stage stepper with tightened scroll runway
 *  5. Product / Capabilities — ProductSection living system capabilities & radar
 *  6. Template Gallery — TemplateGallery (8 parametric topologies with interactive previews)
 *  7. Scene Builder Preview — SceneBuilderPreview CAD studio stage list + viewport
 *  8. Presentation Mode Preview — PresentationModePreview walkthrough deck & talking notes
 *  9. Analytics Preview — AnalyticsPreview views, completion rate, & drop-off telemetry
 * 10. Examples — ExamplesSection production flow showcases with live simulation
 * 11. Pricing — PricingSection transparent architectural tiers
 * 12. Auth CTA — AuthCTASection start building call-to-action
 * 13. Footer — FooterSection platform status & navigation telemetry
 */

import { useRef, useState, useEffect } from 'react'
import Nav from '../components/Nav'
import Loader from '../components/Loader'
import SchematicEngine, { type SchematicEngineHandle } from '../components/SchematicEngine'
import EngineHUD from '../components/EngineHUD'
import ProblemSection from '../components/ProblemSection'
import HowItWorks from '../components/HowItWorks'
import ProductSection from '../components/ProductSection'
import TemplateGallery from '../components/TemplateGallery'
import SceneBuilderPreview from '../components/SceneBuilderPreview'
import PresentationModePreview from '../components/PresentationModePreview'
import AnalyticsPreview from '../components/AnalyticsPreview'
import ExamplesSection from '../components/ExamplesSection'
import PricingSection from '../components/PricingSection'
import AuthCTASection from '../components/AuthCTASection'
import FooterSection from '../components/FooterSection'
import useReducedMotion from '../hooks/useReducedMotion'
import { useUIStore } from '../stores/uiStore'

const TOTAL_SCREENS = 8

export default function Landing() {
  const engineRef = useRef<SchematicEngineHandle>(null)
  const [loaded, setLoaded] = useState(false)
  const [canvasReady, setCanvasReady] = useState(false)
  const reducedMotion = useReducedMotion()
  const setIntroActive = useUIStore((s) => s.setIntroActive)

  useEffect(() => {
    setIntroActive(!loaded)
  }, [loaded, setIntroActive])

  return (
    <div className="bg-blueprint-ink text-blueprint-paper min-h-screen overflow-x-hidden selection:bg-brass/30 selection:text-blueprint-paper">
      {/* ─── 0. Cinematic Staged Loader ─── */}
      {!loaded && <Loader canvasReady={canvasReady} onDone={() => setLoaded(true)} />}

      {/* ─── 1. Nav: Global brand bar, sound controller, and anchor links ─── */}
      <Nav hideSoundToggle={!loaded} />

      {/* ─── 2. Hero: Persistent 3D Vector Engine + Interactive EngineHUD Story ─── */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          opacity: loaded || reducedMotion ? 1 : 0,
          transition: 'opacity 1200ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <SchematicEngine ref={engineRef} onReady={() => setCanvasReady(true)} />
        {/* Vignette overlay */}
        <div className="absolute inset-0 pointer-events-none hero-vignette" />
      </div>

      {/* Fixed HTML HUD Overlay Driven by 3D Scroll Progress */}
      <EngineHUD />

      {/* Scroll Track Spacer for 3D Camera Path */}
      <div
        id="engine-scroll-spacer"
        className="relative w-full pointer-events-none"
        style={{
          height: `${TOTAL_SCREENS * 100}vh`,
        }}
      />

      {/* ─── Continuous Scroll Sections in Exact Required Order (3 through 12) ─── */}
      <main id="main-content" className="relative z-20">
        {/* 3. The Problem: "Why X fails" statements on light blueprint-paper */}
        <ProblemSection />

        {/* 4. How It Works: 4-stage stepper with tightened runway & rail */}
        <HowItWorks />

        {/* 5. Product / Capabilities: Living system graph & risk radar */}
        <ProductSection />

        {/* 6. Template Gallery: 8 parametric topologies & interactive previews */}
        <TemplateGallery />

        {/* 7. Scene Builder Preview: Real CAD studio stage list + viewport */}
        <SceneBuilderPreview />

        {/* 8. Presentation Mode Preview: Presenter walkthrough & talking notes */}
        <PresentationModePreview />

        {/* 9. Analytics Preview: Audience views, completion, & drop-off telemetry */}
        <AnalyticsPreview />

        {/* 10. Examples: Production flow showcases with live simulation */}
        <ExamplesSection />

        {/* 11. Pricing: Predictable architectural pricing tiers */}
        <PricingSection />

        {/* 12. Auth CTA: Start building call-to-action */}
        <AuthCTASection />
      </main>

      {/* ─── 13. Footer: Platform status & telemetry ─── */}
      <FooterSection />
    </div>
  )
}
