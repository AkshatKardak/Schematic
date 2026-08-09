/**
 * Landing.tsx — Sazabi-style storytelling experience + full landing sections + 3D spatial cursor movement
 */

import { useRef, useState } from 'react'
import Nav from '../components/Nav'
import Loader from '../components/Loader'
import SchematicEngine, { type SchematicEngineHandle } from '../components/SchematicEngine'
import EngineHUD from '../components/EngineHUD'
import ProductSection from '../components/ProductSection'
import TemplatesSection from '../components/TemplatesSection'
import ExamplesSection from '../components/ExamplesSection'
import PricingSection from '../components/PricingSection'
import AuthCTASection from '../components/AuthCTASection'
import FooterSection from '../components/FooterSection'
import { useSpatialPointer } from '../lib/useSpatialPointer'

const TOTAL_SCREENS = 10  // 10 chapters × ~100vh each

export default function Landing() {
  const engineRef = useRef<SchematicEngineHandle>(null)
  const [loaded, setLoaded] = useState(false)
  const { rotateX, rotateY } = useSpatialPointer(0.35)

  const reducedMotion =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false

  return (
    <div
      style={{
        background: '#060E18',
        overflowX: 'hidden',
        perspective: '1200px',
      }}
    >
      {/* ─── cinematic loader */}
      {!reducedMotion && !loaded && (
        <Loader onDone={() => setLoaded(true)} />
      )}

      {/* ─── minimal top nav */}
      <Nav />

      {/* ─── persistent 3D canvas (fixed, behind everything) */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          opacity: loaded || reducedMotion ? 1 : 0,
          transition: 'opacity 1200ms cubic-bezier(0.16,1,0.3,1)',
          pointerEvents: 'none',
        }}
      >
        <SchematicEngine ref={engineRef} />
      </div>

      {/* ─── HTML HUD overlay */}
      <EngineHUD />

      {/* ─── scroll spacer for 3D camera track */}
      <div
        id="engine-scroll-spacer"
        style={{
          position: 'relative',
          height: `${TOTAL_SCREENS * 100}vh`,
          width: '100%',
          pointerEvents: 'none',
        }}
      />

      {/* ─── FULL LANDING PAGE SECTIONS (Scrollable DOM Content with Sazabi 3D Spatial Tilt) */}
      <div
        className="relative z-20 transition-transform duration-150 ease-out"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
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
