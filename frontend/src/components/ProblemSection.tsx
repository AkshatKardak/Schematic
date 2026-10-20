import { useEffect, useRef, useState } from 'react'
import useReducedMotion from '../hooks/useReducedMotion'
import {
  AlertTriangle,
  Layers,
  Activity,
  FileX,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Zap,
  Radio,
  Sparkles,
} from 'lucide-react'

interface ProblemItem {
  id: string
  rule: string
  body: string
  tag: string
  diagnosis: string
  badgeColor: string
}

const PROBLEMS: ProblemItem[] = [
  {
    id: 'screenshots',
    rule: 'Why screenshots fail',
    body: 'A static image cannot show sequence, causality, or scale.',
    tag: 'OUTDATED QUICKLY',
    diagnosis: 'Static captures go obsolete the moment code merges. Dead arrows communicate zero sequence or latency.',
    badgeColor: 'text-amber-400 border-amber-400/30 bg-amber-400/10',
  },
  {
    id: 'slides',
    rule: 'Why slides fail',
    body: 'Bullet points cannot convey interdependence.',
    tag: 'HIDES DEPENDENCIES',
    diagnosis: 'Linear lists hide circular dependencies, back-pressure feedback loops, and catastrophic failover cascades.',
    badgeColor: 'text-rose-400 border-rose-400/30 bg-rose-400/10',
  },
  {
    id: 'diagrams',
    rule: 'Why diagrams fail',
    body: '2D boxes cannot communicate depth or flow.',
    tag: 'LACKS DEPTH',
    diagnosis: 'Flat planes collapse network, compute, and storage layers into an unreadable spaghetti of crossing wires.',
    badgeColor: 'text-amber-400 border-amber-400/30 bg-amber-400/10',
  },
  {
    id: 'deserve',
    rule: 'What systems deserve',
    body: 'Interactive. Navigable. Spatial. Honest.',
    tag: 'LIVING ARCHITECTURE',
    diagnosis: 'Living 3D topology with deterministic state, temporal playback, real telemetry, and verifiable causality.',
    badgeColor: 'text-signal-cyan border-signal-cyan/30 bg-signal-cyan/10',
  },
]

export default function ProblemSection() {
  const reducedMotion = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const timerRef = useRef<number | null>(null)

  // Auto-advance every 5s unless hovered or prefers-reduced-motion
  useEffect(() => {
    if (reducedMotion || isPaused) return
    timerRef.current = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PROBLEMS.length)
    }, 5000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [reducedMotion, isPaused])

  const activeProblem = PROBLEMS[activeIndex]

  return (
    <section
      id="problem"
      className="bg-blueprint-ink border-t border-chalk-line/15 py-24 md:py-32 px-6 md:px-12 lg:px-20 text-chalk-line relative overflow-hidden"
    >
      {/* Blueprint Grid Background Pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #C9D6E3 1px, transparent 1px), linear-gradient(to bottom, #C9D6E3 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="flex items-center gap-6 mb-8">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
            CONTEXT &amp; MOTIVATION
          </p>
          <span className="flex-1 h-px bg-chalk-line/15" />
          <span className="font-mono text-[10px] text-chalk-line/40 uppercase tracking-widest hidden sm:inline">
            SYSTEM ARCHITECTURE ANALYSIS
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16">
          <h2
            className="font-display font-bold text-chalk-line uppercase"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.25rem)', lineHeight: 1.05, letterSpacing: '-0.015em' }}
          >
            Technical systems<br />
            deserve better than slides.
          </h2>
          <p className="max-w-md text-sm text-chalk-line/70 leading-relaxed font-mono">
            Static graphics cannot represent living software architecture. Click any failure mode below to inspect the
            structural breakdown.
          </p>
        </div>

        {/* Two-Column Interactive Layout */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Left Column: Failure Modes Selector */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            {PROBLEMS.map((item, idx) => {
              const isSelected = activeIndex === idx
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveIndex(idx)}
                  className={`text-left p-5 transition-all duration-300 rounded-sm border relative overflow-hidden group ${
                    isSelected
                      ? 'bg-chalk-line/[0.08] border-brass/70 shadow-sm'
                      : 'bg-chalk-line/[0.02] border-chalk-line/15 hover:border-chalk-line/30 hover:bg-chalk-line/[0.04]'
                  }`}
                  aria-pressed={isSelected}
                >
                  {/* Active highlight indicator bar */}
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1 transition-all duration-300 ${
                      isSelected ? (idx === 3 ? 'bg-signal-cyan' : 'bg-brass') : 'bg-transparent'
                    }`}
                  />

                  {/* Top metadata row */}
                  <div className="flex items-center justify-between gap-3 mb-2 pl-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-brass tracking-wider">
                        0{idx + 1} //
                      </span>
                      <span className="font-mono text-xs uppercase font-semibold text-chalk-line/70 tracking-wider">
                        {item.rule}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-sm border ${item.badgeColor}`}
                    >
                      {item.tag}
                    </span>
                  </div>

                  {/* Main statement */}
                  <p
                    className={`font-display font-bold text-base md:text-lg mb-2 pl-2 transition-colors duration-200 ${
                      isSelected ? 'text-blueprint-paper' : 'text-chalk-line/80 group-hover:text-blueprint-paper'
                    }`}
                  >
                    {item.body}
                  </p>

                  {/* Expanded diagnosis */}
                  <p
                    className={`text-xs font-mono text-chalk-line/60 pl-2 leading-relaxed transition-opacity duration-300 ${
                      isSelected ? 'opacity-100' : 'opacity-60'
                    }`}
                  >
                    {item.diagnosis}
                  </p>

                  {/* Progress bar if active and not paused */}
                  {isSelected && !reducedMotion && !isPaused && (
                    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-chalk-line/10 overflow-hidden">
                      <div
                        className={`h-full ${idx === 3 ? 'bg-signal-cyan' : 'bg-brass'}`}
                        style={{
                          animation: 'problemProgress 5000ms linear infinite',
                        }}
                      />
                    </div>
                  )}
                </button>
              )
            })}
          </div>

          {/* Right Column: Architectural Explainer Diagram Canvas */}
          <div className="lg:col-span-7 flex flex-col rounded-sm border border-chalk-line/20 bg-blueprint-ink/90 relative overflow-hidden shadow-2xl">
            {/* Diagram Header Bar */}
            <div className="flex items-center justify-between border-b border-chalk-line/15 px-4 py-3 bg-chalk-line/[0.04]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-2 h-2 rounded-full ${
                    activeIndex === 3 ? 'bg-signal-cyan animate-pulse' : 'bg-amber-400'
                  }`}
                />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-chalk-line">
                  ARCHITECTURAL ANALYSIS
                </span>
              </div>

              {/* Stepper Controls */}
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-brass font-bold">
                  0{activeIndex + 1} / 0{PROBLEMS.length}
                </span>
                <div className="flex items-center border border-chalk-line/20 rounded-sm overflow-hidden">
                  <button
                    onClick={() => setActiveIndex((prev) => (prev - 1 + PROBLEMS.length) % PROBLEMS.length)}
                    className="p-1 hover:bg-chalk-line/15 text-chalk-line/70 hover:text-chalk-line transition-colors"
                    aria-label="Previous failure mode"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setActiveIndex((prev) => (prev + 1) % PROBLEMS.length)}
                    className="p-1 hover:bg-chalk-line/15 text-chalk-line/70 hover:text-chalk-line transition-colors border-l border-chalk-line/20"
                    aria-label="Next failure mode"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Diagram Visual Stage */}
            <div className="p-6 md:p-8 flex-1 min-h-[360px] flex items-center justify-center relative bg-blueprint-ink">
              {/* Mode 0: Why Screenshots Fail */}
              {activeIndex === 0 && (
                <div className="w-full flex flex-col gap-4">
                  <div className="border border-dashed border-red-500/40 bg-red-950/20 p-4 rounded-sm relative overflow-hidden">
                    {/* Stale Screenshot Warning Banner */}
                    <div className="flex items-center justify-between border-b border-red-500/30 pb-2 mb-3">
                      <div className="flex items-center gap-2 text-rose-400 font-mono text-xs font-bold">
                        <AlertTriangle className="w-4 h-4" />
                        <span>EXPORT_2023_ARCH_FINAL_v2.PNG</span>
                      </div>
                      <span className="font-mono text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-sm">
                        DRIFT: +180 DAYS STALE
                      </span>
                    </div>

                    {/* Diagram Nodes with broken schema */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-2">
                      <div className="border border-chalk-line/20 bg-chalk-line/[0.04] p-3 rounded-sm">
                        <div className="font-mono text-[10px] text-chalk-line/50">ENTRY GATEWAY</div>
                        <div className="font-display font-bold text-sm text-chalk-line mt-1">Auth API v1</div>
                        <div className="font-mono text-[9px] text-rose-400 mt-2 flex items-center gap-1">
                          <FileX className="w-3 h-3" /> DEPRECATED ENDPOINT
                        </div>
                      </div>

                      <div className="border border-dashed border-amber-500/40 bg-amber-500/5 p-3 rounded-sm flex flex-col justify-center items-center text-center">
                        <span className="font-mono text-[10px] text-amber-300">TEMPORAL VOID</span>
                        <span className="font-mono text-xs font-bold text-chalk-line mt-1">??? LATENCY ???</span>
                        <span className="font-mono text-[9px] text-chalk-line/50 mt-1">Zero sequence timeline</span>
                      </div>

                      <div className="border border-chalk-line/20 bg-chalk-line/[0.04] p-3 rounded-sm">
                        <div className="font-mono text-[10px] text-chalk-line/50">STORAGE CLUSTER</div>
                        <div className="font-display font-bold text-sm text-chalk-line mt-1">User DB (Master)</div>
                        <div className="font-mono text-[9px] text-rose-400 mt-2 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> REPLACED IN PROD
                        </div>
                      </div>
                    </div>

                    {/* Animated Scan Line */}
                    {!reducedMotion && (
                      <div
                        className="absolute left-0 right-0 h-0.5 bg-rose-400/60 shadow-[0_0_8px_rgba(244,63,94,0.8)] pointer-events-none"
                        style={{
                          animation: 'scanLine 3s ease-in-out infinite',
                        }}
                      />
                    )}
                  </div>

                  <div className="bg-chalk-line/[0.04] border border-chalk-line/15 p-3 rounded-sm flex items-center justify-between text-xs font-mono text-chalk-line/70">
                    <span className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-brass" />
                      <span>Result: PNG artifacts rot immediately after pull requests merge.</span>
                    </span>
                    <span className="text-rose-400 font-bold hidden sm:inline">0% RUNTIME FIDELITY</span>
                  </div>
                </div>
              )}

              {/* Mode 1: Why Slides Fail */}
              {activeIndex === 1 && (
                <div className="w-full flex flex-col gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Left: What the slide presented */}
                    <div className="border border-chalk-line/15 bg-chalk-line/[0.03] p-4 rounded-sm">
                      <div className="font-mono text-[10px] text-chalk-line/50 uppercase tracking-wider mb-2">
                        SLIDE DECK BULLET LIST
                      </div>
                      <ul className="space-y-2 text-xs font-mono text-chalk-line/80">
                        <li className="flex items-start gap-2">
                          <span className="text-chalk-line/40">•</span>
                          <span>Frontend dispatches checkout payload</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-chalk-line/40">•</span>
                          <span>Worker queues inventory allocation</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-chalk-line/40">•</span>
                          <span>Payment processor charges customer</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-chalk-line/40">•</span>
                          <span>Receipt emailed to customer</span>
                        </li>
                      </ul>
                      <div className="mt-4 pt-2 border-t border-chalk-line/10 font-mono text-[10px] text-amber-400">
                        Linear presentation masks circular failover loops.
                      </div>
                    </div>

                    {/* Right: The actual circular deadlock */}
                    <div className="border border-rose-500/30 bg-rose-950/20 p-4 rounded-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[10px] text-rose-400 uppercase tracking-wider font-bold">
                          ACTUAL CIRCULAR DEADLOCK
                        </span>
                        <span className="font-mono text-[9px] text-rose-300 bg-rose-900/50 px-1.5 py-0.5 rounded-sm">
                          504 TIMEOUT
                        </span>
                      </div>

                      <div className="relative py-2 flex items-center justify-center">
                        <svg viewBox="0 0 200 100" className="w-full h-24">
                          <rect x="10" y="30" width="55" height="36" rx="2" fill="#1A2530" stroke="#C9D6E3" strokeWidth="1" />
                          <text x="37" y="52" fill="#F4F2EC" fontSize="8" fontFamily="monospace" textAnchor="middle">API GW</text>

                          <rect x="135" y="30" width="55" height="36" rx="2" fill="#1A2530" stroke="#C9D6E3" strokeWidth="1" />
                          <text x="162" y="52" fill="#F4F2EC" fontSize="8" fontFamily="monospace" textAnchor="middle">WORKER</text>

                          {/* Forward & Backward circular arrows */}
                          <path d="M 65 40 C 95 20, 105 20, 135 40" fill="none" stroke="#F43F5E" strokeWidth="1.5" strokeDasharray="3 3" />
                          <path d="M 135 60 C 105 80, 95 80, 65 60" fill="none" stroke="#F43F5E" strokeWidth="1.5" strokeDasharray="3 3" />

                          <circle cx="100" cy="27" r="3" fill="#F43F5E">
                            {!reducedMotion && (
                              <animate attributeName="opacity" values="1;0.2;1" dur="1s" repeatCount="indefinite" />
                            )}
                          </circle>
                          <circle cx="100" cy="73" r="3" fill="#F43F5E">
                            {!reducedMotion && (
                              <animate attributeName="opacity" values="0.2;1;0.2" dur="1s" repeatCount="indefinite" />
                            )}
                          </circle>
                        </svg>
                      </div>

                      <div className="font-mono text-[10px] text-rose-300/90 text-center">
                        Unhandled back-pressure cascade leads to thread starvation.
                      </div>
                    </div>
                  </div>

                  <div className="bg-chalk-line/[0.04] border border-chalk-line/15 p-3 rounded-sm flex items-center justify-between text-xs font-mono text-chalk-line/70">
                    <span className="flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-brass" />
                      <span>Result: Slides hide systemic cascade failure points until outages occur.</span>
                    </span>
                    <span className="text-amber-400 font-bold hidden sm:inline">HIDDEN COUPLING</span>
                  </div>
                </div>
              )}

              {/* Mode 2: Why 2D Diagrams Fail */}
              {activeIndex === 2 && (
                <div className="w-full flex flex-col gap-4">
                  <div className="border border-chalk-line/20 bg-chalk-line/[0.02] p-4 rounded-sm relative">
                    <div className="flex items-center justify-between mb-3 border-b border-chalk-line/10 pb-2">
                      <span className="font-mono text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" />
                        <span>FLAT 2D CANVAS COLLISION (12 OVERLAPPING ARROWS)</span>
                      </span>
                      <span className="font-mono text-[9px] text-chalk-line/50">Z-INDEX DEPTH = 0</span>
                    </div>

                    <div className="relative py-2 flex items-center justify-center">
                      <svg viewBox="0 0 320 120" className="w-full h-32">
                        {/* Chaotic overlapping lines */}
                        <line x1="30" y1="20" x2="290" y2="100" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="2 2" />
                        <line x1="30" y1="100" x2="290" y2="20" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="2 2" />
                        <line x1="80" y1="10" x2="240" y2="110" stroke="#C9D6E3" strokeWidth="1" opacity="0.4" />
                        <line x1="160" y1="10" x2="160" y2="110" stroke="#F43F5E" strokeWidth="1.5" />

                        {/* Collision warning indicators at intersection */}
                        <circle cx="160" cy="60" r="10" fill="#F43F5E" fillOpacity="0.2" stroke="#F43F5E" strokeWidth="1" />
                        <text x="160" y="63" fill="#F4F2EC" fontSize="8" fontFamily="monospace" textAnchor="middle">⊗</text>

                        {/* Flattened Boxes */}
                        <rect x="15" y="40" width="50" height="40" rx="2" fill="#1A2530" stroke="#C9D6E3" strokeWidth="1" />
                        <text x="40" y="62" fill="#F4F2EC" fontSize="7" fontFamily="monospace" textAnchor="middle">CLIENT</text>

                        <rect x="135" y="8" width="50" height="30" rx="2" fill="#1A2530" stroke="#C9D6E3" strokeWidth="1" />
                        <text x="160" y="25" fill="#F4F2EC" fontSize="7" fontFamily="monospace" textAnchor="middle">REDIS</text>

                        <rect x="255" y="40" width="50" height="40" rx="2" fill="#1A2530" stroke="#C9D6E3" strokeWidth="1" />
                        <text x="280" y="62" fill="#F4F2EC" fontSize="7" fontFamily="monospace" textAnchor="middle">AURORA</text>
                      </svg>
                    </div>

                    <div className="font-mono text-[10px] text-amber-300/80 text-center mt-1">
                      Network ingress, worker execution, and persistent storage squashed onto one unreadable plane.
                    </div>
                  </div>

                  <div className="bg-chalk-line/[0.04] border border-chalk-line/15 p-3 rounded-sm flex items-center justify-between text-xs font-mono text-chalk-line/70">
                    <span className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-brass" />
                      <span>Result: 2D diagram spaghetti makes verifying architecture impossible.</span>
                    </span>
                    <span className="text-amber-400 font-bold hidden sm:inline">ZERO DEPTH PLANES</span>
                  </div>
                </div>
              )}

              {/* Mode 3: What Systems Deserve (Living Spatial Vector CAD) */}
              {activeIndex === 3 && (
                <div className="w-full flex flex-col gap-4">
                  <div className="border border-signal-cyan/40 bg-signal-cyan/[0.03] p-4 rounded-sm relative overflow-hidden">
                    <div className="flex items-center justify-between mb-3 border-b border-signal-cyan/20 pb-2">
                      <span className="font-mono text-xs font-bold text-signal-cyan flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>SCHEMATIC 3D SPATIAL TOPOLOGY // MULTI-TIER CONDUIT</span>
                      </span>
                      <span className="font-mono text-[9px] bg-signal-cyan/20 text-signal-cyan px-2 py-0.5 rounded-sm border border-signal-cyan/30 flex items-center gap-1">
                        <Activity className="w-3 h-3 animate-spin" /> LIVE SIMULATION
                      </span>
                    </div>

                    {/* Spatial 3D isometric representation */}
                    <div className="relative py-2 flex items-center justify-center">
                      <svg viewBox="0 0 340 130" className="w-full h-32">
                        {/* Tier 1: Ingress Layer */}
                        <g>
                          <polygon points="40,20 120,5 240,5 160,20" fill="#0E2238" stroke="#4CB8C4" strokeWidth="1" strokeOpacity="0.4" />
                          <rect x="80" y="8" width="80" height="20" rx="2" fill="#1A2530" stroke="#4CB8C4" strokeWidth="1.5" />
                          <text x="120" y="21" fill="#4CB8C4" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
                            EDGE CLOUDFLARE
                          </text>
                        </g>

                        {/* Tier 2: Compute Mesh */}
                        <g>
                          <polygon points="40,65 120,50 240,50 160,65" fill="#0E2238" stroke="#4CB8C4" strokeWidth="1" strokeOpacity="0.4" />
                          <rect x="60" y="52" width="70" height="20" rx="2" fill="#1A2530" stroke="#C9D6E3" strokeWidth="1" />
                          <text x="95" y="65" fill="#F4F2EC" fontSize="8" fontFamily="monospace" textAnchor="middle">
                            K8S WORKER
                          </text>

                          <rect x="150" y="52" width="70" height="20" rx="2" fill="#1A2530" stroke="#C9D6E3" strokeWidth="1" />
                          <text x="185" y="65" fill="#F4F2EC" fontSize="8" fontFamily="monospace" textAnchor="middle">
                            KAFKA BUS
                          </text>
                        </g>

                        {/* Tier 3: Storage State */}
                        <g>
                          <polygon points="40,110 120,95 240,95 160,110" fill="#0E2238" stroke="#4CB8C4" strokeWidth="1" strokeOpacity="0.4" />
                          <rect x="100" y="98" width="90" height="20" rx="2" fill="#1A2530" stroke="#A67C3D" strokeWidth="1.5" />
                          <text x="145" y="111" fill="#A67C3D" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
                            DISTRIBUTED DB
                          </text>
                        </g>

                        {/* Dynamic Catmull-Rom Connectors between tiers */}
                        <path d="M 120 28 C 120 40, 95 40, 95 52" fill="none" stroke="#4CB8C4" strokeWidth="1.5" />
                        <path d="M 120 28 C 120 40, 185 40, 185 52" fill="none" stroke="#4CB8C4" strokeWidth="1.5" />
                        <path d="M 185 72 C 185 85, 145 85, 145 98" fill="none" stroke="#4CB8C4" strokeWidth="1.5" />

                        {/* Flowing packet dots */}
                        {!reducedMotion && (
                          <>
                            <circle r="3" fill="#4CB8C4">
                              <animateMotion path="M 120 28 C 120 40, 95 40, 95 52" dur="1.8s" repeatCount="indefinite" />
                            </circle>
                            <circle r="3" fill="#4CB8C4">
                              <animateMotion path="M 120 28 C 120 40, 185 40, 185 52" dur="2.2s" repeatCount="indefinite" />
                            </circle>
                            <circle r="3" fill="#A67C3D">
                              <animateMotion path="M 185 72 C 185 85, 145 85, 145 98" dur="1.6s" repeatCount="indefinite" />
                            </circle>
                          </>
                        )}
                      </svg>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-chalk-line/80 border-t border-signal-cyan/20 pt-2">
                      <span className="flex items-center gap-1.5 text-signal-cyan">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Multi-plane depth preserves true causal sequence</span>
                      </span>
                      <span className="text-brass font-bold">14ms TRANSIT LATENCY</span>
                    </div>
                  </div>

                  <div className="bg-signal-cyan/[0.04] border border-signal-cyan/20 p-3 rounded-sm flex items-center justify-between text-xs font-mono text-chalk-line/80">
                    <span className="flex items-center gap-2">
                      <Radio className="w-3.5 h-3.5 text-signal-cyan" />
                      <span>Result: Spatial 3D CAD renders living causality directly from codebase specs.</span>
                    </span>
                    <span className="text-signal-cyan font-bold hidden sm:inline">100% DETERMINISTIC</span>
                  </div>
                </div>
              )}
            </div>

            {/* Diagnostic Footer Telemetry Strip */}
            <div className="border-t border-chalk-line/15 px-4 py-2.5 bg-chalk-line/[0.02] flex items-center justify-between text-[11px] font-mono text-chalk-line/60">
              <div className="flex items-center gap-4">
                <span>INSPECTOR: <strong className="text-chalk-line">{activeProblem.rule}</strong></span>
                <span className="hidden md:inline text-chalk-line/30">|</span>
                <span className="hidden md:inline">CODE: <strong className="text-brass">0x0{activeIndex + 1}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                {PROBLEMS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveIndex(i)}
                    className={`w-5 h-5 rounded-sm font-mono text-[10px] flex items-center justify-center transition-colors ${
                      activeIndex === i
                        ? 'bg-brass text-blueprint-ink font-bold'
                        : 'border border-chalk-line/20 text-chalk-line/60 hover:border-chalk-line/40'
                    }`}
                    aria-label={`Select diagnosis 0${i + 1}`}
                  >
                    0{i + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Embedded CSS Keyframes for Scanline and Progress */}
      <style>{`
        @keyframes problemProgress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        @keyframes scanLine {
          0% { top: 0%; opacity: 0.8; }
          50% { top: 95%; opacity: 0.8; }
          100% { top: 0%; opacity: 0.8; }
        }
      `}</style>
    </section>
  )
}
