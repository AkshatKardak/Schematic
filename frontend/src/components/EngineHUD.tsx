import { useMemo, useRef, useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { engineProgress, subscribeToEngineProgress } from '../lib/engineProgress'
import { isSoundMuted, toggleSound, subscribeToSound, playUiClick } from '../lib/soundEngine'

interface StoryChapter {
  id: string
  num: string
  label: string
  eyebrow: string
  title: string
  description: string
  metric: string
  type: 'topology' | 'alert' | 'chat' | 'agent' | 'compiler' | 'presentation'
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
    id: 'agents',
    num: '04',
    label: 'AGENTS',
    eyebrow: '04 · CODING AGENTS WELCOME',
    title: 'Coding Agent & PR Dispatch',
    description: 'Claude Code, Cursor, Codex, Copilot — whatever coding tools you run. Schematic integrates tightly with coding agents to dispatch remediation PRs straight from node incidents.',
    metric: 'AGENT DISPATCH READY',
    type: 'agent',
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

function useLandingNarrativeVisible(): boolean {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const checkVisibility = () => {
      const spacer = document.getElementById('engine-scroll-spacer')
      if (!spacer) return
      const rect = spacer.getBoundingClientRect()
      const isVisible = rect.bottom > 40 && rect.top < window.innerHeight
      setVisible(isVisible)
    }

    window.addEventListener('scroll', checkVisibility, { passive: true })
    window.addEventListener('resize', checkVisibility, { passive: true })
    checkVisibility()
    return () => {
      window.removeEventListener('scroll', checkVisibility)
      window.removeEventListener('resize', checkVisibility)
    }
  }, [])

  return visible
}

/* ─────────────────────────────────────────────────────────────
 * Sazabi-grade Interactive Live Cards for Each Chapter
 * ───────────────────────────────────────────────────────────── */

/** Chapter 01: Live Topology Mesh Card */
function TopologyInteractiveCard() {
  const [packetRate, setPacketRate] = useState(64)

  return (
    <div className="w-full max-w-lg rounded-lg border border-signal-cyan/40 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-[0_16px_50px_rgba(0,0,0,0.7)] animate-fade-in text-left">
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
    <div className="w-full max-w-lg rounded-lg border border-oxide-red/40 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-[0_16px_50px_rgba(0,0,0,0.7)] animate-fade-in text-left">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-oxide-red/20 text-oxide-red">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-heading text-xs font-bold text-chalk-line">Schematic Telemetry</span>
              <span className="rounded bg-oxide-red/15 px-1.5 py-0.2 font-mono text-[9px] font-bold text-oxide-red uppercase">HIGH PRIORITY</span>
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
          className="rounded bg-oxide-red/90 px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white hover:bg-oxide-red transition-colors shadow"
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
    <div className="w-full max-w-lg space-y-2.5 rounded-lg border border-brass/40 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-[0_16px_50px_rgba(0,0,0,0.7)] animate-fade-in text-left">
      {/* User message */}
      <div className="flex items-start gap-2.5 rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2.5">
        <div className="h-6 w-6 rounded bg-chalk-line/20 flex items-center justify-center font-mono text-[10px] text-chalk-line font-bold">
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
      <div className="flex items-start gap-2.5 rounded border border-brass/30 bg-brass/10 p-2.5">
        <div className="h-6 w-6 rounded bg-brass flex items-center justify-center font-mono text-[10px] text-blueprint-ink font-bold">
          AI
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="font-heading text-xs font-bold text-brass">Schematic Copilot</span>
            <span className="font-mono text-[9px] text-brass/60">Node Graph AST</span>
          </div>
          <p className="font-body text-xs text-chalk-line/90 mt-0.5">
            Isolated node <code className="bg-blueprint-ink px-1 rounded text-signal-cyan font-mono text-[11px]">API Gateway (0x8F)</code> and <code className="bg-blueprint-ink px-1 rounded text-signal-cyan font-mono text-[11px]">Kafka Ingress #4</code>. Root cause: connection pool exhaustion.
          </p>
        </div>
      </div>
    </div>
  )
}

/** Chapter 04: Coding Agents & GitHub PR Integration */
function AgentInteractiveCard() {
  return (
    <div className="w-full max-w-lg rounded-lg border border-olive-success/40 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-[0_16px_50px_rgba(0,0,0,0.7)] animate-fade-in text-left">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-2 w-2 rounded-full bg-olive-success animate-ping" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-olive-success font-bold">
          CLAUDE CODE & CURSOR INTEGRATION
        </span>
      </div>

      {/* GitHub PR card snippet */}
      <div className="flex items-center gap-3 rounded border border-chalk-line/15 bg-blueprint-ink/70 p-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-chalk-line/10 text-chalk-line">
          <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate font-mono text-xs font-semibold text-chalk-line">
            fix: auto-rebalance kafka partition shards & backoff
          </p>
          <p className="font-mono text-[10px] text-chalk-line/50">
            #2920 dispatched by <span className="text-olive-success font-semibold">schematic-bot</span> via Cursor
          </p>
        </div>
      </div>
    </div>
  )
}

/** Chapter 05: AST Markdown/YAML Compiler Card */
function CompilerInteractiveCard() {
  return (
    <div className="w-full max-w-lg rounded-lg border border-signal-cyan/40 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-[0_16px_50px_rgba(0,0,0,0.7)] animate-fade-in text-left font-mono">
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-2 mb-2 text-[10px]">
        <span className="text-signal-cyan uppercase font-bold">architecture_spec.md → 3D SCENE</span>
        <span className="text-chalk-line/40">AST PARSER</span>
      </div>
      <pre className="text-[11px] text-chalk-line/80 leading-relaxed overflow-x-auto p-2.5 bg-blueprint-ink/90 rounded border border-chalk-line/10">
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
    <div className="w-full max-w-lg rounded-lg border border-brass/50 bg-blueprint-ink/90 p-4 sm:p-5 backdrop-blur-xl shadow-[0_16px_50px_rgba(0,0,0,0.7)] animate-fade-in text-left">
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">
          PUBLISHED 3D SCENE READY
        </span>
        <span className="rounded bg-olive-success/15 px-2 py-0.5 font-mono text-[9px] font-bold text-olive-success uppercase">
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
          className="flex-1 rounded bg-brass py-2 font-mono text-xs font-bold uppercase tracking-wider text-blueprint-ink hover:bg-polished-brass transition-colors text-center"
        >
          Start Building Free →
        </button>
        <Link
          to="/examples"
          className="rounded border border-chalk-line/20 px-3 py-2 font-mono text-xs text-chalk-line/80 hover:text-chalk-line transition-colors"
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

export default function EngineHUD() {
  const navigate = useNavigate()
  const progress = useEngineProgress()
  const narrativeVisible = useLandingNarrativeVisible()
  const activeRange = useMemo(() => getStoryRange(progress), [progress])
  const activeIndex = STORY_CHAPTERS.findIndex((c) => c.id === activeRange.chapter.id)
  const [muted, setMuted] = useState(isSoundMuted())

  useEffect(() => {
    return subscribeToSound((m) => setMuted(m))
  }, [])

  const isHeroState = progress < 0.05
  const isLast = activeIndex === STORY_CHAPTERS.length - 1

  const scrollToStep = (index: number) => {
    playUiClick()
    const spacer = document.getElementById('engine-scroll-spacer')
    if (!spacer) return
    const spacerHeight = spacer.offsetHeight
    const targetScroll = (index / STORY_CHAPTERS.length) * spacerHeight + 80
    window.scrollTo({ top: targetScroll, behavior: 'smooth' })
  }

  const scrollNext = () => {
    playUiClick()
    if (activeIndex < STORY_CHAPTERS.length - 1) {
      scrollToStep(activeIndex + 1)
    } else {
      const productSection = document.getElementById('product')
      if (productSection) {
        productSection.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  const scrollPrev = () => {
    playUiClick()
    if (activeIndex > 0) {
      scrollToStep(activeIndex - 1)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleSoundToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleSound()
  }

  if (!narrativeVisible) return null

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5 md:p-8 select-none overflow-hidden max-h-[100dvh]"
      style={{ height: '100dvh' }}
    >
      {/* ─── Top Header HUD Status ─── */}
      <div className="flex items-center justify-between pointer-events-auto pt-14 md:pt-14 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Sound Toggle */}
          <button
            type="button"
            onClick={handleSoundToggle}
            aria-label={muted ? 'Enable sound' : 'Mute sound'}
            className="flex items-center gap-2 rounded border border-chalk-line/15 bg-blueprint-ink/85 px-2.5 py-1 backdrop-blur-md font-mono text-[10px] uppercase tracking-widest text-chalk-line/70 hover:text-brass hover:border-brass/40 transition-colors"
          >
            <div className="flex h-3 w-4 items-center justify-between">
              <div className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`} style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.9)' }} />
              <div className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`} style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.5)' }} />
              <div className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`} style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(1.0)' }} />
              <div className={`w-0.5 bg-current transition-transform duration-300 ${!muted ? 'animate-pulse' : ''}`} style={{ height: '100%', transform: muted ? 'scaleY(0.2)' : 'scaleY(0.6)' }} />
            </div>
            <span className="hidden sm:inline">Sound: {muted ? 'locked' : 'live'}</span>
          </button>

          {/* Active Story Step Pill */}
          <div className="flex items-center gap-1.5 rounded border border-chalk-line/15 bg-blueprint-ink/85 px-2.5 py-1 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">
              3D TOPOLOGY
            </span>
            <span className="font-mono text-[10px] text-chalk-line/40">·</span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/70">
              {String(activeIndex + 1).padStart(2, '0')} / {String(STORY_CHAPTERS.length).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Stepper Navigation Tabs */}
        <div className="hidden lg:flex items-center gap-1 rounded border border-chalk-line/15 bg-blueprint-ink/85 p-0.5 backdrop-blur-md">
          {STORY_CHAPTERS.map((c, idx) => (
            <button
              key={c.id}
              onClick={() => scrollToStep(idx)}
              className={`rounded px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest transition-all ${
                activeIndex === idx
                  ? 'bg-brass text-blueprint-ink font-bold shadow'
                  : 'text-chalk-line/60 hover:text-chalk-line hover:bg-chalk-line/5'
              }`}
            >
              {c.num} {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Center Display: Compact Hero Headline OR Active Chapter Card ─── */}
      <div className="my-auto flex items-center justify-center pointer-events-auto py-2 min-h-0 shrink">
        {isHeroState ? (
          /* Hero Intro State */
          <div className="max-w-2xl text-center space-y-3 sm:space-y-4 animate-fade-in px-2">
            <div className="inline-flex items-center gap-2 rounded border border-brass/30 bg-brass/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-brass font-semibold backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-brass animate-ping" />
              <span>AI-NATIVE 3D OBSERVABILITY</span>
            </div>

            <h1
              className="font-heading font-extrabold uppercase tracking-tight text-chalk-line leading-[1.06]"
              style={{ fontSize: 'clamp(1.75rem, 4vw, 3.25rem)' }}
            >
              Turn complex systems into <span className="text-brass">3D stories</span> people scroll through.
            </h1>

            <p className="font-body text-xs sm:text-sm text-chalk-line/80 max-w-lg mx-auto leading-relaxed">
              Autonomous alerts, conversational debugging, and coding agent integrations built for teams who ship fast.
            </p>

            <div className="flex flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="btn-brass text-xs py-2.5 px-6 shadow-xl"
              >
                Start Building Free →
              </button>
              <button
                type="button"
                onClick={() => scrollToStep(0)}
                className="rounded border border-chalk-line/25 bg-blueprint-ink/80 px-4 py-2.5 font-mono text-xs uppercase tracking-widest text-chalk-line hover:border-brass hover:text-brass transition-all backdrop-blur-md"
              >
                Explore Storyline ↓
              </button>
            </div>
          </div>
        ) : (
          /* Active Story Step Card */
          <div className="w-full max-w-xl flex flex-col items-center gap-3 animate-fade-in transition-all duration-300">
            {/* Story Chapter Content Description */}
            <div className="text-center max-w-md px-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brass font-bold mb-1">
                {activeRange.chapter.eyebrow}
              </p>
              <h2 className="font-heading text-xl sm:text-2xl font-bold uppercase tracking-tight text-chalk-line leading-tight">
                {activeRange.chapter.title}
              </h2>
              <p className="font-body text-xs text-chalk-line/75 mt-1 line-clamp-2 leading-relaxed">
                {activeRange.chapter.description}
              </p>
            </div>

            {/* Dynamic Interactive Card Based on Chapter Type */}
            {activeRange.chapter.type === 'topology' && <TopologyInteractiveCard />}
            {activeRange.chapter.type === 'alert' && <AlertInteractiveCard />}
            {activeRange.chapter.type === 'chat' && <ChatInteractiveCard />}
            {activeRange.chapter.type === 'agent' && <AgentInteractiveCard />}
            {activeRange.chapter.type === 'compiler' && <CompilerInteractiveCard />}
            {activeRange.chapter.type === 'presentation' && <PresentationInteractiveCard />}

            {/* Chapter Stepper Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={scrollPrev}
                className="rounded border border-chalk-line/20 bg-blueprint-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-chalk-line/70 hover:text-chalk-line hover:border-chalk-line/40 transition-colors"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={scrollNext}
                className="rounded border border-brass/40 bg-brass/15 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink font-bold transition-all"
              >
                {isLast ? 'View Product Specs ↓' : 'Next Chapter →'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ─── Bottom Scroll Guidance Bar ─── */}
      <div className="flex flex-col items-center gap-1.5 pointer-events-auto pb-1 shrink-0">
        <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest text-chalk-line/60">
          <svg className="h-3.5 w-3.5 animate-bounce text-brass" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="2" width="14" height="20" rx="7" />
            <line x1="12" y1="6" x2="12" y2="10" />
          </svg>
          <span>{isHeroState ? 'SCROLL DOWN TO EXPLORE 3D STORY' : 'SCROLL TO NAVIGATE 3D TOPOLOGY'}</span>
        </div>

        {/* Global Progress Bar */}
        <div className="h-1 w-40 sm:w-64 rounded-full bg-chalk-line/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brass to-signal-cyan transition-all duration-150"
            style={{ width: `${Math.max(5, progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}

