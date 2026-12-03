import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import useReducedMotion from '../hooks/useReducedMotion'

interface PresentationModePreviewProps {
  className?: string
  currentSlide?: number
  totalSlides?: number
}

interface SlideData {
  id: number
  title: string
  subtitle: string
  stageName: string
  notes: string[]
  metric: string
}

const SLIDES: SlideData[] = [
  {
    id: 1,
    title: 'High-Level Ingress Topology',
    subtitle: 'System entry point & authentication gate',
    stageName: '01 / Gateway Ingress',
    notes: [
      'Explain TLS termination and certificate rotation handling.',
      'Show that unauthenticated tokens are rejected at the edge before hitting core services.',
    ],
    metric: '99.99% Edge Ingress SLA',
  },
  {
    id: 2,
    title: 'High-Velocity Event Queue Broker',
    subtitle: 'Decoupled asynchronous processing',
    stageName: '02 / Kafka Partitions',
    notes: [
      'Highlight consumer group partition balancing under load surges.',
      'Demonstrate zero message loss during worker redeployments.',
    ],
    metric: '120k Events / Sec Throughput',
  },
  {
    id: 3,
    title: 'Distributed State & Failover Resilience',
    subtitle: 'Cross-region replication & fault tolerance',
    stageName: '03 / Vector & SQL Cluster',
    notes: [
      'Walk through automated primary election when a replica fails.',
      'Show how the living system model visualizes active circuit breakers.',
    ],
    metric: '< 15ms Query Latency P99',
  },
]

export const PresentationModePreview: React.FC<PresentationModePreviewProps> = ({
  className = '',
}) => {
  const [slideIdx, setSlideIdx] = useState(0)
  const reducedMotion = useReducedMotion()

  const current = SLIDES[slideIdx]

  const nextSlide = () => setSlideIdx((i) => (i + 1) % SLIDES.length)
  const prevSlide = () => setSlideIdx((i) => (i - 1 + SLIDES.length) % SLIDES.length)

  return (
    <section
      id="presentation-mode-preview"
      aria-label="Presentation Mode Walkthrough"
      className={`relative z-20 py-24 md:py-32 px-6 md:px-12 bg-transparent border-t border-chalk-line/15 text-chalk-line ${className}`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header in Translucent Panel */}
        <div className="mb-12 rounded-sm bg-blueprint-ink/75 backdrop-blur-md border border-chalk-line/15 p-6 sm:p-8">
          <div className="flex items-center gap-6 mb-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
              PRESENTER WALKTHROUGH
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2
                className="font-display font-bold text-chalk-line uppercase tracking-tight"
                style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)', lineHeight: 1.1 }}
              >
                Walk Stakeholders Through the Story.
              </h2>
              <p className="font-body text-sm text-chalk-line/80 max-w-xl mt-3 leading-relaxed">
                Step-by-step camera walkthroughs driven by structured presenter notes and interactive stage waypoints. Keep leadership focused on causality, not slides.
              </p>
            </div>
            <Link
              to="/register"
              className="btn-brass text-xs py-2.5 px-5 font-bold uppercase tracking-widest shrink-0"
            >
              Experience Presenter Mode →
            </Link>
          </div>
        </div>

        {/* Presenter Walkthrough Deck Frame */}
        <div
          className="rounded-sm border border-chalk-line/20 bg-blueprint-ink text-blueprint-paper shadow-2xl overflow-hidden"
          data-testid="presentation-mode-preview"
        >
          {/* Deck Header Bar */}
          <div className="border-b border-chalk-line/15 bg-blueprint-ink/90 px-6 py-3 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-brass" />
              <span className="font-bold text-chalk-line uppercase tracking-wider">
                PRESENTER MODE // {current.stageName}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[10px] text-chalk-line/60">
                SLIDE {String(slideIdx + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
              </span>
              <span className="rounded-sm border border-brass/30 px-2 py-0.5 text-[9px] uppercase tracking-wider text-brass font-bold">
                PRESENTER SYNC ON
              </span>
            </div>
          </div>

          {/* Slide Body: Visual Stage Waypoint + Speaker Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
            {/* Visual Viewport (7 cols) */}
            <div className="lg:col-span-7 bg-[#050C15] p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-chalk-line/10 relative overflow-hidden">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-signal-cyan font-bold block mb-1">
                  CURRENT WAYPOINT FOCUS
                </span>
                <h3 className="font-display font-bold text-xl sm:text-2xl uppercase tracking-tight text-chalk-line mb-2">
                  {current.title}
                </h3>
                <p className="font-body text-xs text-chalk-line/70">
                  {current.subtitle}
                </p>
              </div>

              {/* Waypoint Visual Diagram */}
              <div className="my-6 flex items-center justify-center">
                <svg viewBox="0 0 420 140" className="w-full max-w-md h-auto" fill="none" role="img" aria-label="Waypoint Stage Visualization">
                  <path d="M 40 70 L 160 70 L 260 70 L 380 70" stroke="#30465C" strokeWidth="2" strokeDasharray="4 4" />
                  
                  {/* Highlighted active waypoint segment */}
                  {slideIdx === 0 && <line x1="40" y1="70" x2="160" y2="70" stroke="#4CB8C4" strokeWidth="3" />}
                  {slideIdx === 1 && <line x1="160" y1="70" x2="260" y2="70" stroke="#A67C3D" strokeWidth="3" />}
                  {slideIdx === 2 && <line x1="260" y1="70" x2="380" y2="70" stroke="#6E8B5C" strokeWidth="3" />}

                  {[
                    { x: 40, label: 'INGRESS', active: slideIdx === 0, color: '#4CB8C4' },
                    { x: 160, label: 'AUTH', active: slideIdx === 0 || slideIdx === 1, color: '#A67C3D' },
                    { x: 260, label: 'KAFKA', active: slideIdx === 1 || slideIdx === 2, color: '#6E8B5C' },
                    { x: 380, label: 'STATE', active: slideIdx === 2, color: '#C9D6E3' },
                  ].map((node) => (
                    <g key={node.label}>
                      <circle
                        cx={node.x}
                        cy="70"
                        r={node.active ? 14 : 10}
                        fill="#0E2238"
                        stroke={node.active ? node.color : '#30465C'}
                        strokeWidth={node.active ? 3 : 1.5}
                      />
                      <circle cx={node.x} cy="70" r="3.5" fill={node.active ? node.color : '#30465C'} />
                      <text x={node.x} y="105" textAnchor="middle" fill="#C9D6E3" fontSize="9" fontFamily="monospace">
                        {node.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono border-t border-chalk-line/10 pt-3 text-chalk-line/60">
                <span>STAGE TARGET: <strong className="text-brass">{current.stageName}</strong></span>
                <span className="text-signal-cyan font-semibold">{current.metric}</span>
              </div>
            </div>

            {/* Speaker Notes & Cue Panel (5 cols) */}
            <div className="lg:col-span-5 bg-blueprint-ink p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-chalk-line/10 text-brass font-mono text-[10px] uppercase tracking-widest font-bold">
                  <span>✦ ARCHITECT SPEAKING NOTES</span>
                </div>

                <div className="space-y-4 mb-6">
                  {current.notes.map((note, idx) => (
                    <div key={idx} className="flex items-start gap-3 text-xs leading-relaxed font-body text-chalk-line/80">
                      <span className="font-mono text-brass font-bold text-xs mt-0.5">0{idx + 1}.</span>
                      <p>{note}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-sm border border-chalk-line/15 bg-blueprint-ink/60 p-3 text-[11px] font-mono text-chalk-line/60">
                  <span className="text-brass font-bold block mb-1">AUDIENCE CUE:</span>
                  "Direct attention to the interactive circuit breaker node on the left viewport."
                </div>
              </div>

              {/* Deck Navigation Controls */}
              <div className="pt-6 border-t border-chalk-line/10 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={prevSlide}
                  className="rounded-sm border border-chalk-line/25 px-4 py-2 font-mono text-xs uppercase tracking-widest text-chalk-line/80 hover:text-chalk-line hover:border-chalk-line/50 transition-colors"
                >
                  ← Previous
                </button>
                <div className="flex gap-1.5">
                  {SLIDES.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Go to slide ${i + 1}`}
                      onClick={() => setSlideIdx(i)}
                      className={`h-2 rounded-full transition-all ${
                        i === slideIdx ? 'w-6 bg-brass' : 'w-2 bg-chalk-line/30 hover:bg-chalk-line/60'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={nextSlide}
                  className="rounded-sm bg-brass px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-blueprint-ink hover:bg-polished-brass transition-colors"
                >
                  Next Slide →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default PresentationModePreview
