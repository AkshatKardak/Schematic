/**
 * Landing.tsx
 * ─────────────────────────────────────────────────────────────
 * The entire landing page is ONE experience:
 *   - SchematicEngine   → fixed R3F canvas, never unmounted
 *   - EngineHUD         → fixed HTML overlay driven by scroll progress
 *   - #engine-scroll-spacer → tall empty div that provides the scroll track
 *
 * There are NO sections, NO heroes, NO feature rows.
 * All content lives inside EngineHUD and is revealed by scroll progress.
 */

import { useRef, useEffect } from 'react'
import Nav from '../components/Nav'
import Loader from '../components/Loader'
import SchematicEngine, { type SchematicEngineHandle } from '../components/SchematicEngine'
import EngineHUD from '../components/EngineHUD'
import { useState } from 'react'

const TOTAL_SCREENS = 10  // 10 chapters × ~100vh each

export default function Landing() {
  const engineRef = useRef<SchematicEngineHandle>(null)
  const [loaded, setLoaded] = useState(false)

  const reducedMotion =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false

  return (
    <div
      style={{
        background: '#060E18',
        // Do NOT set overflow-hidden here — we need page scroll
        overflowX: 'hidden',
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
          opacity: loaded || reducedMotion ? 1 : 0,
          transition: 'opacity 1200ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <SchematicEngine ref={engineRef} />
      </div>

      {/* ─── HTML HUD overlay */}
      <EngineHUD />

      {/* ─── scroll spacer — this is the only real DOM content.
            ScrollTrigger pins to its top and scrubs to its bottom.
            Height = TOTAL_SCREENS × 100vh so each chapter gets
            ~100vh of scroll travel. */}
      <div
        id="engine-scroll-spacer"
        style={{
          position: 'relative',
          height: `${TOTAL_SCREENS * 100}vh`,
          width: '100%',
          // Transparent — the canvas and HUD paint on top
          pointerEvents: 'none',
        }}
      />
    </div>
  )
}
