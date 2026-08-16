/**
 * Landing.tsx — Sazabi-style storytelling experience + full landing sections
 */

import { useRef, useState } from 'react'
import Nav from '../components/Nav'
import Loader from '../components/Loader'
import SchematicEngine, { type SchematicEngineHandle } from '../components/SchematicEngine'
import EngineHUD from '../components/EngineHUD'
import CanvasErrorBoundary from '../components/CanvasErrorBoundary'
import ProductSection from '../components/ProductSection'
import TemplatesSection from '../components/TemplatesSection'
import ExamplesSection from '../components/ExamplesSection'
import PricingSection from '../components/PricingSection'
import AuthCTASection from '../components/AuthCTASection'
import FooterSection from '../components/FooterSection'

const TOTAL_SCREENS = 7  // 6 story chapters + hero buffer

export default function Landing() {
  const engineRef = useRef<SchematicEngineHandle>(null)
  const [loaded, setLoaded] = useState(false)

  return (
    <div
      style={{
        background: '#060E18',
        overflowX: 'hidden',
        perspective: '1200px',
        minHeight: '100vh',
      }}
    >
      {/* ─── Cinematic Loader ─── */}
      {!loaded && (
        <Loader onDone={() => setLoaded(true)} />
      )}

      {/* ─── Top Navigation Bar ─── */}
      <Nav />

      {/* ─── Persistent 3D Canvas ─── */}
      <CanvasErrorBoundary>
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 0,
            opacity: loaded ? 1 : 0,
            transition: 'opacity 700ms cubic-bezier(0.16, 1, 0.3, 1)',
            pointerEvents: 'none',
          }}
        >
          <SchematicEngine ref={engineRef} />
        </div>
      </CanvasErrorBoundary>

      {/* ─── Interactive HUD & Storyline Overlay ─── */}
      {loaded && <EngineHUD />}

      {/* ─── Scroll Spacer for 3D Camera Track ─── */}
      <div
        id="engine-scroll-spacer"
        style={{
          position: 'relative',
          height: `${TOTAL_SCREENS * 100}vh`,
          width: '100%',
          pointerEvents: 'none',
        }}
      />

      {/* ─── Full Product Sections Following Narrative ─── */}
      <div className="relative z-20">
        <ProductSection />
        <TemplatesSection />
        <ExamplesSection />
        <PricingSection />
        <AuthCTASection />
        <FooterSection />
      </div>
    </div>
  )
}
