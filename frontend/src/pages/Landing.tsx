/**
 * Landing.tsx — Unified Schematic Landing Page & 3D Interactive Story Flow
 * ───────────────────────────────────────────────────────────────────────
 * Orchestrates the full product narrative:
 * 1. Global Loader (Deterministic readiness)
 * 2. Nav (Global brand bar & sound controller)
 * 3. SchematicEngine (Fixed 3D R3F vector topology engine)
 * 4. EngineHUD (Interactive 6-chapter scroll story overlay)
 * 5. #engine-scroll-spacer (Scroll track for 3D camera travel)
 * 6. ProductSection (Living system capabilities & radar)
 * 7. HowItWorks (4-stage process workflow)
 * 8. ExamplesSection (Interactive production flow showcases with live simulation)
 * 9. TemplatesSection (3D topologies & parametric curves)
 * 10. PricingSection (Transparent pricing tiers)
 * 11. AuthCTASection (Start building call-to-action)
 * 12. FooterSection (Footer & platform telemetry)
 */

import { useRef, useState, useEffect } from 'react'
import Nav from '../components/Nav'
import Loader from '../components/Loader'
import SchematicEngine, { type SchematicEngineHandle } from '../components/SchematicEngine'
import EngineHUD from '../components/EngineHUD'
import ProductSection from '../components/ProductSection'
import HowItWorks from '../components/HowItWorks'
import ExamplesSection from '../components/ExamplesSection'
import TemplatesSection from '../components/TemplatesSection'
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
      {/* ─── 1. Cinematic Staged Loader ─── */}
      {!loaded && <Loader canvasReady={canvasReady} onDone={() => setLoaded(true)} />}

      {/* ─── 2. Top Navigation Bar (Sound toggle visible only after intro completes) ─── */}
      <Nav hideSoundToggle={!loaded} />

      {/* ─── 3. Persistent 3D Canvas (Fixed, Behind everything) ─── */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          opacity: loaded || reducedMotion ? 1 : 0,
          transition: 'opacity 1200ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <SchematicEngine ref={engineRef} onReady={() => setCanvasReady(true)} />
        {/* Vignette overlay transparent center -> rgba(14,34,56,0.55) edges */}
        <div className="absolute inset-0 pointer-events-none hero-vignette" />
      </div>

      {/* ─── 4. Fixed HTML HUD Overlay (Driven by 3D Scroll Progress) ─── */}
      <EngineHUD />

      {/* ─── 5. Scroll Spacer for 3D Camera Track ─── */}
      <div
        id="engine-scroll-spacer"
        className="relative w-full pointer-events-none"
        style={{
          height: `${TOTAL_SCREENS * 100}vh`,
        }}
      />

      {/* ─── 6. Full Product Sections Following Narrative ─── */}
      <main id="main-content" className="relative z-20">
        <ProductSection />
        <HowItWorks />
        <ExamplesSection />
        <TemplatesSection />
        <PricingSection />
        <AuthCTASection />
      </main>

      {/* ─── 7. Footer ─── */}
      <FooterSection />
    </div>
  )
}
