/**
 * IntroNarrative.tsx — Dynamic Story Overlays & Interactive Live Cards
 * ─────────────────────────────────────────────────────────────────────
 * Renders the headline, explanation, and interactive simulation cards
 * for each chapter with full screen-reader accessibility equivalents.
 */

import { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import { INTRO_CHAPTERS, type IntroChapter } from './introConfig'
import { useProjectStore } from '../../stores/projectStore'
import { type SystemView } from '../../lib/systemModel'

interface IntroNarrativeProps {
  activeStep: number
  onNext: () => void
  onPrev: () => void
}

/* ─────────────────────────────────────────────────────────────
 * Interactive Step 01: Input Requirement Prompt Card
 * ───────────────────────────────────────────────────────────── */
function Step0InputCard() {
  return (
    <div className="w-full max-w-lg rounded-lg border border-brass/40 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-2xl text-left font-mono">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brass animate-pulse" />
          <span className="text-[10px] uppercase tracking-widest text-brass font-bold">
            NATURAL LANGUAGE PRODUCT SPEC
          </span>
        </div>
        <span className="text-[9px] text-chalk-line/50 uppercase">SOURCE: PRODUCT SPEC</span>
      </div>

      <div className="rounded border border-chalk-line/15 bg-blueprint-ink/60 p-3 text-xs text-chalk-line leading-relaxed">
        <p className="text-brass/90 font-semibold mb-1">“Requirement Spec:”</p>
        <p className="text-chalk-line/80 font-sans text-xs">
          Build a connected retail stock tracking platform with barcode checkouts, atomic inventory ledger updates, autonomous low-stock threshold alerts, and automated supplier replenishment without single points of failure.
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between text-[10px] text-chalk-line/60">
        <span>STATUS: INGESTION READY</span>
        <span className="text-signal-cyan">COMPILER AST READY →</span>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * Interactive Step 02: AST Semantic Entity Extraction Card
 * ───────────────────────────────────────────────────────────── */
function Step1ParseCard() {
  return (
    <div className="w-full max-w-lg rounded-lg border border-signal-cyan/40 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-2xl text-left font-mono">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-signal-cyan animate-pulse" />
          <span className="text-[10px] uppercase tracking-widest text-signal-cyan font-bold">
            SEMANTIC ENTITIES IDENTIFIED
          </span>
        </div>
        <span className="text-[9px] text-signal-cyan bg-signal-cyan/10 px-1.5 py-0.5 rounded border border-signal-cyan/20">
          94% CONFIDENCE
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2">
          <span className="text-[9px] text-brass uppercase block">ACTOR</span>
          <span className="font-bold text-chalk-line">Store Operations Lead</span>
        </div>
        <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2">
          <span className="text-[9px] text-signal-cyan uppercase block">BOUNDARY</span>
          <span className="font-bold text-chalk-line">API Gateway (TLS/JWT)</span>
        </div>
        <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2">
          <span className="text-[9px] text-olive-success uppercase block">SERVICE</span>
          <span className="font-bold text-chalk-line">Stock Service (gRPC)</span>
        </div>
        <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2">
          <span className="text-[9px] text-brass uppercase block">DATABASE</span>
          <span className="font-bold text-chalk-line">Inventory DB (ACID)</span>
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * Interactive Step 03: Living Topology Mesh Card
 * ───────────────────────────────────────────────────────────── */
function Step2MapCard() {
  return (
    <div className="w-full max-w-lg rounded-lg border border-chalk-line/25 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-2xl text-left font-mono">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-olive-success" />
          <span className="text-[10px] uppercase tracking-widest text-chalk-line font-bold">
            LIVING GRAPH TELEMETRY
          </span>
        </div>
        <span className="text-[10px] text-chalk-line/60">8 NODES · 7 CONDUITS</span>
      </div>

      <div className="flex items-center justify-between text-xs py-1">
        <span className="text-chalk-line/70">SPLINE TRAJECTORY:</span>
        <span className="text-brass font-bold">Catmull-Rom (0.5 tension)</span>
      </div>
      <div className="flex items-center justify-between text-xs py-1">
        <span className="text-chalk-line/70">GRAPH HEALTH:</span>
        <span className="text-olive-success font-bold">96 / 100 · Optimal</span>
      </div>
      <div className="flex items-center justify-between text-xs py-1">
        <span className="text-chalk-line/70">DATA INTEGRITY:</span>
        <span className="text-signal-cyan font-bold">100% Typed Relationships</span>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * Interactive Step 04: SPOF Failure Simulation Alert Card
 * ───────────────────────────────────────────────────────────── */
function Step3SimulateCard() {
  return (
    <div className="w-full max-w-lg rounded-lg border border-oxide-red/60 bg-blueprint-ink/95 p-4 sm:p-5 backdrop-blur-xl shadow-2xl text-left font-mono animate-fade-in">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-oxide-red animate-ping" />
          <span className="text-[10px] uppercase tracking-widest text-oxide-red font-bold">
            CRITICAL HEALTH ALERT · SPOF DETECTED
          </span>
        </div>
        <span className="text-[9px] bg-oxide-red/20 text-oxide-red px-1.5 py-0.5 rounded border border-oxide-red/30 font-bold">
          SCORE: 64/100
        </span>
      </div>

      <p className="text-xs text-chalk-line/90 font-sans mb-3">
        <strong className="text-oxide-red font-mono font-bold uppercase">[Incident]</strong> Notification Service latency exceeded 5000ms. Direct synchronous calls blocked the checkout pipeline.
      </p>

      <div className="rounded border border-oxide-red/30 bg-oxide-red/10 p-2.5 text-[11px] text-chalk-line/80">
        <span className="text-brass font-bold block mb-0.5">Affected Critical Path:</span>
        Stock Service → Alert Sentry (Direct Push Failure)
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * Interactive Step 05: AI Self-Healing & Recovery Card
 * ───────────────────────────────────────────────────────────── */
function Step4HealCard() {
  return (
    <div className="w-full max-w-lg rounded-lg border border-olive-success/50 bg-blueprint-ink/95 p-4 sm:p-5 backdrop-blur-xl shadow-2xl text-left font-mono animate-fade-in">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-olive-success" />
          <span className="text-[10px] uppercase tracking-widest text-olive-success font-bold">
            EXPLAINABLE ARCHITECTURAL RECOVERY
          </span>
        </div>
        <span className="text-[9px] bg-olive-success/20 text-olive-success px-1.5 py-0.5 rounded border border-olive-success/30 font-bold">
          SCORE: 96/100
        </span>
      </div>

      <div className="space-y-2 text-xs font-sans text-chalk-line/85">
        <p>
          <strong className="text-brass font-mono">Schematic Recommendation:</strong> Decouple alert notification into an asynchronous Dead-Letter Queue with 5-day retention.
        </p>
        <div className="rounded border border-olive-success/30 bg-olive-success/10 p-2 font-mono text-[11px] text-olive-success flex items-center gap-2">
          <span>✓</span>
          <span>Async Dead-Letter Queue inserted into topology. Checkout pipeline decoupled.</span>
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * Interactive Step 06: Multi-Perspective View Explorer Card
 * ───────────────────────────────────────────────────────────── */
function Step5ExploreCard() {
  const { activeView, setActiveView } = useProjectStore()
  const views: { id: SystemView; label: string }[] = [
    { id: 'architecture', label: 'Architecture' },
    { id: 'security', label: 'Security' },
    { id: 'reliability', label: 'Reliability' },
    { id: 'data-flow', label: 'Data Flow' },
  ]

  return (
    <div className="w-full max-w-lg rounded-lg border border-brass/50 bg-blueprint-ink/95 p-4 sm:p-5 backdrop-blur-xl shadow-2xl text-left font-mono animate-fade-in">
      <div className="flex items-center justify-between mb-3 border-b border-chalk-line/10 pb-2">
        <span className="text-[10px] uppercase tracking-widest text-brass font-bold">
          SWITCH PERSPECTIVE PROJECTION
        </span>
        <span className="text-[9px] text-olive-success bg-olive-success/10 px-1.5 py-0.5 rounded border border-olive-success/30">
          ALL PROJECTIONS SYNCED
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4">
        {views.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setActiveView(v.id)}
            className={`rounded px-3 py-2 text-xs uppercase tracking-wider transition-all text-left flex items-center justify-between ${
              activeView === v.id
                ? 'bg-brass text-blueprint-ink font-bold shadow'
                : 'border border-chalk-line/15 bg-blueprint-ink/60 text-chalk-line/70 hover:text-chalk-line hover:border-chalk-line/40'
            }`}
          >
            <span>{v.label}</span>
            {activeView === v.id && <span>●</span>}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-chalk-line/10">
        <Link
          to="/register"
          className="flex-1 rounded bg-brass py-2.5 text-center font-mono text-xs font-bold uppercase tracking-wider text-blueprint-ink hover:bg-polished-brass transition-colors shadow"
        >
          Open Schematic Studio →
        </Link>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * Master IntroNarrative Component
 * ───────────────────────────────────────────────────────────── */
export default memo(function IntroNarrative({ activeStep, onNext, onPrev }: IntroNarrativeProps) {
  const chapter: IntroChapter = INTRO_CHAPTERS[activeStep] || INTRO_CHAPTERS[0]
  const isFirst = activeStep === 0
  const isLast = activeStep === INTRO_CHAPTERS.length - 1

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-4 text-center pointer-events-auto px-4">
      {/* Screen Reader Full Text Alternative */}
      <p className="sr-only">
        Chapter {chapter.stepNumber} of 06: {chapter.title}. {chapter.description} Current status: {chapter.statusLabel}.
      </p>

      {/* Eyebrow & Status Badge */}
      <div className="inline-flex items-center gap-2 rounded border border-brass/30 bg-blueprint-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brass backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
        <span>{chapter.eyebrow}</span>
        <span className="text-chalk-line/30">·</span>
        <span className="text-chalk-line/70">{chapter.statusLabel}</span>
      </div>

      {/* Title & Description */}
      <div className="space-y-2">
        <h2 className="font-heading font-bold text-2xl sm:text-3xl uppercase tracking-tight text-chalk-line leading-tight">
          {chapter.title}
        </h2>
        <p className="font-body text-xs sm:text-sm text-chalk-line/75 max-w-lg mx-auto leading-relaxed">
          {chapter.description}
        </p>
      </div>

      {/* Dynamic Interactive Card for Active Step */}
      <div className="w-full flex justify-center mt-1">
        {activeStep === 0 && <Step0InputCard />}
        {activeStep === 1 && <Step1ParseCard />}
        {activeStep === 2 && <Step2MapCard />}
        {activeStep === 3 && <Step3SimulateCard />}
        {activeStep === 4 && <Step4HealCard />}
        {activeStep === 5 && <Step5ExploreCard />}
      </div>

      {/* Narrative Stepper Navigation */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={isFirst}
          className="rounded border border-chalk-line/20 bg-blueprint-ink/80 px-4 py-1.5 font-mono text-[10px] uppercase tracking-widest text-chalk-line/70 hover:text-chalk-line hover:border-chalk-line/40 disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          ← Prev
        </button>

        <span className="font-mono text-[10px] text-chalk-line/50">
          {String(activeStep + 1).padStart(2, '0')} / {String(INTRO_CHAPTERS.length).padStart(2, '0')}
        </span>

        <button
          type="button"
          onClick={onNext}
          className="rounded border border-brass/40 bg-brass/15 px-4 py-1.5 font-mono text-[10px] uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink font-bold transition-all"
        >
          {isLast ? 'Explore Full Architecture Specs ↓' : 'Next Chapter →'}
        </button>
      </div>
    </div>
  )
})
