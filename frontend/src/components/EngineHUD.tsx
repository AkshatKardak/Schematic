import { useMemo, useRef, useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { engineProgress, subscribeToEngineProgress } from '../lib/engineProgress'
import { playUiClick } from '../lib/soundEngine'
import SoundToggle from './SoundToggle'
import ChaosControlDeck from './ChaosControlDeck'

interface StoryChapter {
  id: string
  num: string
  label: string
  eyebrow: string
  title: string
  description: string
  metric: string
  type: 'topology' | 'alert' | 'chat' | 'chaos' | 'compiler' | 'presentation'
}

const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    id: 'topology',
    num: '01',
    label: 'TOPOLOGY',
    eyebrow: '01 · 3D VECTOR TOPOLOGY',
    title: 'Parametric 3D Flow Topologies',
    description: 'Render complex microservices, Kafka pipelines, and logistics floors along deterministic Catmull-Rom splines as visitors scroll — zero video rendering required.',
    metric: '60 FPS CATMULL-ROM',
    type: 'topology',
  },
  {
    id: 'alerts',
    num: '02',
    label: 'ALERTS',
    eyebrow: '02 · AUTONOMOUS ALERTS',
    title: 'Autonomous System Alerts',
    description: 'Rich, actionable telemetry and anomaly alerts that "just work". No complex rule configuration required. Get notified instantly when service limits or latency thresholds breach.',
    metric: 'ZERO LATENCY DETECT',
    type: 'alert',
  },
  {
    id: 'chat',
    num: '03',
    label: 'CHAT',
    eyebrow: '03 · CONVERSATIONAL DEBUGGING',
    title: 'Conversational Node Debugging',
    description: 'Interrogate your live topology in plain language. Stop digging through mountains of telemetry and disconnected dashboards. Ask questions, isolate bottlenecks, get instant answers.',
    metric: 'NATURAL LANGUAGE AST',
    type: 'chat',
  },
  {
    id: 'chaos',
    num: '04',
    label: 'CHAOS DECK',
    eyebrow: '04 · LIVE CHAOS & TRAFFIC SIMULATOR',
    title: 'Interactive Resilience & Surge Deck',
    description: 'Simulate high-velocity traffic surges (100 to 10,000 req/sec), inject latency, or kill nodes to observe backpressure, dead-letter queues, and circuit breaker activations in real time.',
    metric: 'LIVE RESILIENCE DECK',
    type: 'chaos',
  },
  {
    id: 'compiler',
    num: '05',
    label: 'COMPILER',
    eyebrow: '05 · DOCS-AS-CODE COMPILER',
    title: 'Markdown to 3D Scene Compiler',
    description: 'Version control your product explainers directly in Git alongside Markdown docs. Schematic parses structured YAML and Markdown headings into validated 3D stage scenes automatically.',
    metric: 'AST GENERATION',
    type: 'compiler',
  },
  {
    id: 'presentation',
    num: '06',
    label: 'PRESENT',
    eyebrow: '06 · AR/VR & EMBED READY',
    title: 'Interactive Presentations & Embeds',
    description: 'Publish guided 3D explainers to public share links, documentation embeds, or spatial headsets. Observe engagement with granular stage drop-off analytics.',
    metric: '1-CLICK EMBED & VR',
    type: 'presentation',
  },
]

interface StoryRange {
  start: number
  end: number
  chapter: StoryChapter
}

const STORY_RANGES: readonly StoryRange[] = STORY_CHAPTERS.map((chapter, index) => ({
  start: index / STORY_CHAPTERS.length,
  end: (index + 1) / STORY_CHAPTERS.length,
  chapter,
}))

function getStoryRange(progress: number): StoryRange {
  return STORY_RANGES.find(({ start, end }) => progress >= start && progress < end) ?? STORY_RANGES[STORY_RANGES.length - 1]
}

function useEngineProgress(): number {
  const [progress, setProgress] = useState(engineProgress.progress)
  const lastPercentRef = useRef(Math.round(engineProgress.progress * 100))

  useEffect(() => subscribeToEngineProgress((nextProgress) => {
    const percent = Math.round(nextProgress * 100)
    if (percent === lastPercentRef.current) return
    lastPercentRef.current = percent
    setProgress(nextProgress)
  }), [])

  return progress
}

/* ─────────────────────────────────────────────────────────────
 * Sazabi-grade Interactive Live Cards for Each Chapter
 * ───────────────────────────────────────────────────────────── */

/** Chapter 01: Live Topology Mesh Card */
function TopologyInteractiveCard() {
  const [packetRate, setPacketRate] = useState(64)

  return (
    <div className="w-full max-w-lg rounded-sm border border-signal-cyan/40 bg-blueprint-ink p-4 sm:p-5 animate-fade-in text-left">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-signal-cyan animate-pulse" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-signal-cyan font-bold">
            3D VECTOR MESH TELEMETRY
          </span>
        </div>
        <span className="font-mono text-[10px] text-chalk-line/60">8 NODES · 11 CONDUITS</span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3 font-mono text-xs">
        <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2.5">
          <p className="text-[9px] text-chalk-line/50 uppercase">SPLINE INTERPOLATION</p>
          <p className="font-bold text-chalk-line mt-0.5">Catmull-Rom 0.5</p>
        </div>
        <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2.5">
          <p className="text-[9px] text-chalk-line/50 uppercase">RENDER LATENCY</p>
          <p className="font-bold text-signal-cyan mt-0.5">Sub-millisecond</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs font-mono pt-1">
        <span className="text-chalk-line/70">PACKET THROUGHPUT:</span>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min="20"
            max="120"
            value={packetRate}
            onChange={(e) => setPacketRate(Number(e.target.value))}
            className="h-1.5 w-28 accent-signal-cyan cursor-pointer"
          />
          <span className="text-signal-cyan font-bold">{packetRate} k/s</span>
        </div>
      </div>
    </div>
  )
}

/** Chapter 02: Sazabi Autonomous Alerts Card */
function AlertInteractiveCard() {
  return (
    <div className="w-full max-w-lg rounded-sm border border-signal-cyan/40 bg-blueprint-ink p-4 sm:p-5 animate-fade-in text-left">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-signal-cyan/15 text-signal-cyan">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-heading text-xs font-bold text-chalk-line">Schematic Telemetry</span>
              <span className="rounded-sm bg-signal-cyan/15 px-1.5 py-0.2 font-mono text-[9px] font-bold text-signal-cyan uppercase">ALERT</span>
            </div>
            <p className="font-heading text-sm font-bold text-chalk-line leading-tight">
              Ingress Gateway: 340% Shard Surge
            </p>
          </div>
        </div>
        <span className="font-mono text-[10px] text-chalk-line/40">LIVE</span>
      </div>

      <div className="space-y-2 font-body text-xs text-chalk-line/80">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-brass font-semibold">Impact: </span>
          <span>Elevated latency detected on shard partition #4. Downstream queues responding within SLA.</span>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-chalk-line/10 flex items-center gap-2">
        <Link
          to="/register"
          className="rounded-sm bg-signal-cyan px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-blueprint-ink hover:brightness-110 transition-colors"
        >
          Isolate Anomaly Node →
        </Link>
      </div>
    </div>
  )
}

/** Chapter 03: Conversational Debugging Chat Dialogue */
function ChatInteractiveCard() {
  return (
    <div className="w-full max-w-lg space-y-2.5 rounded-sm border border-brass/40 bg-blueprint-ink p-4 sm:p-5 animate-fade-in text-left">
      {/* User message */}
      <div className="flex items-start gap-2.5 rounded-sm border border-chalk-line/10 bg-blueprint-ink p-2.5">
        <div className="h-6 w-6 rounded-sm bg-chalk-line/20 flex items-center justify-center font-mono text-[10px] text-chalk-line font-bold">
          DEV
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="font-heading text-xs font-bold text-chalk-line">Infrastructure Lead</span>
            <span className="font-mono text-[9px] text-chalk-line/40">Just now</span>
          </div>
          <p className="font-body text-xs text-chalk-line/80 mt-0.5">
            <span className="text-brass font-bold">@Schematic</span> Which microservices breached latency thresholds during the 09:00 spike?
          </p>
        </div>
      </div>

      {/* AI Bot Response */}
      <div className="flex items-start gap-2.5 rounded-sm border border-brass/30 bg-blueprint-ink p-2.5">
        <div className="h-6 w-6 rounded-sm bg-brass flex items-center justify-center font-mono text-[10px] text-blueprint-ink font-bold">
          AI
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="font-heading text-xs font-bold text-brass">Schematic Copilot</span>
            <span className="font-mono text-[9px] text-brass/60">Node Graph AST</span>
          </div>
          <p className="font-body text-xs text-chalk-line/90 mt-0.5">
            Isolated node <code className="bg-blueprint-ink px-1 rounded-sm text-signal-cyan font-mono text-[11px]">API Gateway (0x8F)</code> and <code className="bg-blueprint-ink px-1 rounded-sm text-signal-cyan font-mono text-[11px]">Kafka Ingress #4</code>. Root cause: connection pool exhaustion.
          </p>
        </div>
      </div>
    </div>
  )
}

/** Chapter 04: Chaos & Traffic Surge Simulation Deck */
function ChaosInteractiveCard() {
  return <ChaosControlDeck compact className="w-full max-w-lg" />
}

/** Chapter 05: AST Markdown/YAML Compiler Card */
function CompilerInteractiveCard() {
  return (
    <div className="w-full max-w-lg rounded-sm border border-signal-cyan/40 bg-blueprint-ink p-4 sm:p-5 animate-fade-in text-left font-mono">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-2 text-[10px]">
        <span className="text-signal-cyan uppercase font-bold">architecture_spec.md → 3D SCENE</span>
        <span className="text-chalk-line/40">AST PARSER</span>
      </div>
      <pre className="text-[11px] text-chalk-line/80 leading-relaxed overflow-x-auto p-2.5 bg-blueprint-ink rounded-sm border border-chalk-line/10">
        <code>
          <span className="text-brass">---</span>{'\n'}
          <span className="text-signal-cyan">topology:</span> linear_pipeline{'\n'}
          <span className="text-signal-cyan">nodes:</span> [API_Gateway, Kafka_Cluster, Vector_DB]{'\n'}
          <span className="text-brass">---</span>{'\n'}
          <span className="text-chalk-line font-bold"># Stage 01: Ingestion Gateway</span>{'\n'}
          High-velocity JSON events streaming at 24k ops/sec.
        </code>
      </pre>
    </div>
  )
}

/** Chapter 06: Presentation & Embed Preview */
function PresentationInteractiveCard() {
  const navigate = useNavigate()

  return (
    <div className="w-full max-w-lg rounded-sm border border-brass/50 bg-blueprint-ink p-4 sm:p-5 animate-fade-in text-left">
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">
          PUBLISHED 3D SCENE READY
        </span>
        <span className="rounded-sm bg-olive-success/15 px-2 py-0.5 font-mono text-[9px] font-bold text-olive-success uppercase">
          READY FOR EMBED & VR
        </span>
      </div>

      <p className="font-body text-xs text-chalk-line/80 mb-4">
        Share this interactive 3D spatial model with stakeholders via secure public link or documentation iframe embed.
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="flex-1 rounded-sm bg-brass py-2 font-mono text-xs font-bold uppercase tracking-wider text-blueprint-ink hover:bg-polished-brass transition-colors text-center"
        >
          Start Building Free →
        </button>
        <Link
          to="/examples"
          className="rounded-sm border border-chalk-line/20 px-3 py-2 font-mono text-xs text-chalk-line/80 hover:text-chalk-line transition-colors"
        >
          View Examples
        </Link>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * Master EngineHUD Component
 * ───────────────────────────────────────────────────────────── */

export interface EngineHUDProps {
  showSoundControl?: boolean
}

export default function EngineHUD({ showSoundControl = false }: EngineHUDProps) {
  const navigate = useNavigate()
  const progress = useEngineProgress()
  const [selectedChapterIdx, setSelectedChapterIdx] = useState<number | null>(null)
  const activeRange = useMemo(() => {
    if (selectedChapterIdx !== null) return STORY_RANGES[selectedChapterIdx] ?? STORY_RANGES[0]
    return getStoryRange(progress)
  }, [progress, selectedChapterIdx])
  const activeIndex = STORY_CHAPTERS.findIndex((c) => c.id === activeRange.chapter.id)
  const [displayedRange, setDisplayedRange] = useState(activeRange)
  const [captionOpacity, setCaptionOpacity] = useState(1)

  useEffect(() => {
    if (activeRange.chapter.id !== displayedRange.chapter.id) {
      setCaptionOpacity(0)
      const timer = setTimeout(() => {
        setDisplayedRange(activeRange)
        setCaptionOpacity(1)
      }, 200)
      return () => clearTimeout(timer)
    }
  }, [activeRange, displayedRange])

  const isHeroState = selectedChapterIdx === null
  const isLast = activeIndex === STORY_CHAPTERS.length - 1

  const selectChapter = (index: number | null) => {
    playUiClick()
    setSelectedChapterIdx((prev) => (prev === index ? null : index))
  }

  const scrollNext = () => {
    playUiClick()
    if (isHeroState) {
      setSelectedChapterIdx(0)
    } else if (activeIndex < STORY_CHAPTERS.length - 1) {
      setSelectedChapterIdx(activeIndex + 1)
    } else {
      const problemSection = document.getElementById('problem')
      if (problemSection) {
        problemSection.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  const scrollPrev = () => {
    playUiClick()
    if (selectedChapterIdx !== null && selectedChapterIdx > 0) {
      setSelectedChapterIdx(selectedChapterIdx - 1)
    } else {
      setSelectedChapterIdx(null)
    }
  }

  return (
    <section
      id="hero"
      aria-label="Hero 3D Topology"
      className="relative z-20 min-h-screen flex flex-col justify-between pt-20 pb-6 px-4 sm:px-8 md:px-12 bg-transparent select-none"
    >
      {/* ─── Top Header HUD Status ─── */}
      <div
        data-testid="hud-chapter-bar"
        className="flex flex-wrap items-center justify-between gap-3 shrink-0"
      >
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Sound Toggle (opt-in, default false to avoid duplication) */}
          {showSoundControl && <SoundToggle />}

          {/* Active Story Step Pill */}
          <div className="flex items-center gap-1.5 rounded-sm border border-chalk-line/20 bg-blueprint-ink/80 backdrop-blur-md px-2.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">
              3D TOPOLOGY
            </span>
            <span className="font-mono text-[10px] text-chalk-line/40">·</span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/80">
              {String(activeIndex + 1).padStart(2, '0')} / {String(STORY_CHAPTERS.length).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Stepper Navigation Tabs */}
        <div className="hidden lg:flex items-center gap-1 rounded-sm border border-chalk-line/20 bg-blueprint-ink/80 backdrop-blur-md p-0.5">
          <button
            type="button"
            onClick={() => selectChapter(null)}
            className={`rounded-sm px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest transition-all ${
              isHeroState
                ? 'bg-brass text-blueprint-ink font-bold'
                : 'text-chalk-line/70 hover:text-chalk-line hover:bg-chalk-line/5'
            }`}
          >
            00 OVERVIEW
          </button>
          {STORY_CHAPTERS.map((c, idx) => (
            <button
              type="button"
              key={c.id}
              onClick={() => selectChapter(idx)}
              className={`rounded-sm px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest transition-all ${
                selectedChapterIdx === idx
                  ? 'bg-brass text-blueprint-ink font-bold'
                  : 'text-chalk-line/70 hover:text-chalk-line hover:bg-chalk-line/5'
              }`}
            >
              {c.num} {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Main Hero Composition (Left Open-Corridor Scrim Panel + 2-Column Chapter Below 1440px) ─── */}
      <div className="my-auto py-4 max-w-7xl w-full mx-auto">
        {isHeroState ? (
          /* Hero Intro State anchored in left empty corridor so 3D nodes stay unobstructed on right */
          <div
            data-testid="hero-headline-panel"
            className="w-full md:w-[46%] max-w-xl rounded-sm border border-chalk-line/20 bg-blueprint-ink/75 backdrop-blur-md p-5 sm:p-7 text-left space-y-4 animate-fade-in"
          >
            <div className="inline-flex items-center gap-2 rounded-sm border border-brass/35 bg-brass/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-brass font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-brass animate-ping" />
              <span>AI-NATIVE 3D OBSERVABILITY</span>
            </div>

            <h1
              data-testid="hero-headline"
              className="font-heading font-extrabold uppercase tracking-tight text-chalk-line leading-[1.06]"
              style={{ fontSize: 'clamp(1.75rem, 3.4vw, 3.0rem)' }}
            >
              YOUR PRODUCT IS A SYSTEM.{' '}
              <span className="text-brass">SHOW PEOPLE HOW IT WORKS.</span>
            </h1>

            <p className="font-body text-xs sm:text-sm text-chalk-line/85 max-w-lg leading-relaxed">
              Turn complex software architecture into interactive, spatial 3D explainers your team and stakeholders can explore.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="btn-brass text-xs py-2.5 px-6"
              >
                Start Building Free →
              </button>
              <button
                type="button"
                onClick={() => selectChapter(3)}
                className="rounded-sm border border-chalk-line/25 bg-blueprint-ink/80 px-4 py-2.5 font-mono text-xs uppercase tracking-widest text-chalk-line/90 hover:border-signal-cyan hover:text-signal-cyan transition-colors"
              >
                Inspect Chaos Deck
              </button>
            </div>
          </div>
        ) : (
          /* Active Chapter: Two-Column Grid below 1440px with explicit max-heights so panels never overlap */
          <div
            className="w-full grid grid-cols-1 md:grid-cols-2 min-[1440px]:grid-cols-1 min-[1440px]:max-w-lg gap-4 items-start transition-opacity duration-300 ease-out"
            style={{ opacity: captionOpacity }}
          >
            {/* Chapter Narrative Card */}
            <div
              data-testid="hud-chapter-card"
              className="rounded-sm border border-chalk-line/20 bg-blueprint-ink/80 backdrop-blur-md p-5 max-h-[380px] overflow-y-auto text-left space-y-3"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brass font-bold">
                {displayedRange.chapter.eyebrow}
              </p>
              <h2 className="font-heading text-xl sm:text-2xl font-bold uppercase tracking-tight text-chalk-line leading-tight">
                {displayedRange.chapter.title}
              </h2>
              <p className="font-body text-xs text-chalk-line/80 leading-relaxed">
                {displayedRange.chapter.description}
              </p>

              {/* Chapter Stepper Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-chalk-line/10">
                <button
                  type="button"
                  onClick={scrollPrev}
                  className="rounded-sm border border-chalk-line/20 bg-blueprint-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-chalk-line/80 hover:text-chalk-line hover:border-chalk-line/40 transition-colors"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  onClick={scrollNext}
                  className="rounded-sm border border-brass/40 bg-brass/15 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink font-bold transition-all"
                >
                  {isLast ? 'View Specs ↓' : 'Next Chapter →'}
                </button>
                <button
                  type="button"
                  onClick={() => selectChapter(null)}
                  className="ml-auto rounded-sm border border-chalk-line/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-chalk-line/60 hover:text-chalk-line"
                >
                  Back to Hero
                </button>
              </div>
            </div>

            {/* Interactive Chaos / Telemetry Card */}
            <div
              data-testid="hud-interactive-panel"
              className="max-h-[400px] overflow-y-auto rounded-sm bg-blueprint-ink/80 backdrop-blur-md"
            >
              {displayedRange.chapter.type === 'topology' && <TopologyInteractiveCard />}
              {displayedRange.chapter.type === 'alert' && <AlertInteractiveCard />}
              {displayedRange.chapter.type === 'chat' && <ChatInteractiveCard />}
              {displayedRange.chapter.type === 'chaos' && <ChaosInteractiveCard />}
              {displayedRange.chapter.type === 'compiler' && <CompilerInteractiveCard />}
              {displayedRange.chapter.type === 'presentation' && <PresentationInteractiveCard />}
            </div>
          </div>
        )}
      </div>

      {/* ─── Bottom Scroll Guidance Bar ─── */}
      <div className="flex flex-col items-center gap-1.5 pb-1 shrink-0">
        <div className="rounded-sm bg-blueprint-ink/75 backdrop-blur-md border border-chalk-line/15 px-3 py-1 flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest text-chalk-line/80">
          <svg className="h-3.5 w-3.5 animate-pulse text-brass" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="2" width="14" height="20" rx="7" />
            <line x1="12" y1="6" x2="12" y2="10" />
          </svg>
          <span>{isHeroState ? 'SCROLL TO EXPLORE ARCHITECTURE ↓' : 'SCROLL TO NAVIGATE 3D TOPOLOGY'}</span>
        </div>

        {/* Global Progress Bar */}
        <div className="h-1 w-40 sm:w-64 rounded-full bg-chalk-line/15 overflow-hidden">
          <div
            className="h-full bg-brass transition-all duration-150"
            style={{ width: `${Math.max(5, progress * 100)}%` }}
          />
        </div>
      </div>
    </section>
  )
}

