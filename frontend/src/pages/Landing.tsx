/**
 * Landing.tsx — Unified Schematic Landing Page & Cinematic Story Flow
 * ───────────────────────────────────────────────────────────────────
 * Orchestrates the full product narrative:
 * 1. Global Loader (5-stage deterministic readiness)
 * 2. IntroStory (Living System Graph: Idea -> Parse -> Topology -> Anomaly -> Self-Healing -> Multi-View)
 * 3. CockpitHero (Mission control & scene readiness)
 * 4. ProblemSection (Why static screenshots & 2D diagrams fail)
 * 5. ProductSection (Living graph, explainable AI, health radar, drift detection)
 * 6. HowItWorks (4-stage workflow process)
 * 7. ExamplesSection (Interactive production flow showcases with live simulation)
 * 8. TemplatesSection (3D topologies & parametric curves)
 * 9. PricingSection (Transparent pricing tiers)
 * 10. AuthCTASection (Start building call-to-action)
 * 11. FooterSection (Footer & platform telemetry)
 */

import { useState } from 'react'
import Nav from '../components/Nav'
import Loader from '../components/Loader'
import IntroStory from '../components/intro/IntroStory'
import CockpitHero from '../components/CockpitHero'
import ProblemSection from '../components/ProblemSection'
import ProductSection from '../components/ProductSection'
import HowItWorks from '../components/HowItWorks'
import ExamplesSection from '../components/ExamplesSection'
import TemplatesSection from '../components/TemplatesSection'
import PricingSection from '../components/PricingSection'
import AuthCTASection from '../components/AuthCTASection'
import FooterSection from '../components/FooterSection'

export default function Landing() {
  const [loaded, setLoaded] = useState(false)

  return (
    <div className="bg-blueprint-ink text-blueprint-paper min-h-screen overflow-x-hidden selection:bg-brass/30 selection:text-blueprint-paper">
      {/* ─── 1. Cinematic Staged Loader ─── */}
      {!loaded && <Loader onDone={() => setLoaded(true)} />}

      {/* ─── 2. Top Navigation Bar ─── */}
      <Nav />

      {/* ─── 3. Main Landing Narrative ─── */}
      <main id="main-content" className="relative z-10">
        {/* Living System Graph Story Stage */}
        <IntroStory />

        {/* Cockpit Mission Control Hero */}
        <div id="cockpit-hero">
          <CockpitHero loaded={loaded} />
        </div>

        {/* Why Static Diagrams Fail */}
        <ProblemSection />

        {/* Living System Capabilities & Architecture Radar */}
        <ProductSection />

        {/* 4-Stage Process Walkthrough */}
        <HowItWorks />

        {/* Live Interactive Showcase Flows */}
        <ExamplesSection />

        {/* 3D Topologies & Template Gallery */}
        <TemplatesSection />

        {/* Transparent Pricing */}
        <PricingSection />

        {/* Call to Action */}
        <AuthCTASection />
      </main>

      {/* ─── 4. Footer ─── */}
      <FooterSection />
    </div>
  )
}
