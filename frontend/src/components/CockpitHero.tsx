import { memo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIntersectionReveal } from '../hooks/useIntersectionReveal'
import useReducedMotion from '../hooks/useReducedMotion'

interface CockpitMetric {
  label: string
  value: string
  tone: 'accent' | 'signal' | 'success'
}

const COCKPIT_METRICS: readonly CockpitMetric[] = [
  { label: 'Scene health', value: '92%', tone: 'success' },
  { label: 'Publish checks', value: 'Ready', tone: 'accent' },
  { label: 'Active version', value: 'v2.4', tone: 'signal' },
]

const TONE_CLASS: Record<CockpitMetric['tone'], string> = {
  accent: 'text-brass',
  signal: 'text-signal-cyan',
  success: 'text-olive-success',
}

const DecorativeGrid = memo(function DecorativeGrid() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 opacity-40"
      style={{
        backgroundImage: 'linear-gradient(rgba(201,214,227,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(201,214,227,0.07) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    />
  )
})

const CockpitFrame = memo(function CockpitFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-3 border border-chalk-line/20 md:inset-6">
      <span className="absolute left-0 top-0 h-7 w-7 -translate-x-px -translate-y-px border-l-2 border-t-2 border-brass" />
      <span className="absolute bottom-0 right-0 h-7 w-7 translate-x-px translate-y-px border-b-2 border-r-2 border-brass" />
    </div>
  )
})

const MetricReadout = memo(function MetricReadout({ metric }: { metric: CockpitMetric }) {
  return (
    <div className="border-l border-chalk-line/15 pl-4">
      <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-chalk-line/50">{metric.label}</p>
      <p className={`mt-1 font-display text-xl font-bold ${TONE_CLASS[metric.tone]}`}>{metric.value}</p>
    </div>
  )
})

const StatusPanel = memo(function StatusPanel() {
  return (
    <div className="border border-chalk-line/15 bg-blueprint-ink/95 p-5">
      <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-signal-cyan">System status</p>
      <dl className="mt-4 grid gap-3 font-mono text-xs text-chalk-line/70">
        <div className="flex justify-between gap-6"><dt>Graph topology</dt><dd className="text-olive-success">Resolved</dd></div>
        <div className="flex justify-between gap-6"><dt>Version history</dt><dd>Tracked</dd></div>
        <div className="flex justify-between gap-6"><dt>Viewer analytics</dt><dd>Available</dd></div>
      </dl>
    </div>
  )
})

function OptionalSignalAnimation({ enabled }: { enabled: boolean }) {
  if (!enabled) return null
  return <span aria-hidden="true" className="absolute right-5 top-5 h-2 w-2 rounded-full bg-signal-cyan motion-signal-once" />
}

export default function CockpitHero({ loaded }: { loaded: boolean }) {
  const navigate = useNavigate()
  const reducedMotion = useReducedMotion()
  const { getRef, isRevealed } = useIntersectionReveal<HTMLElement>({ disabled: reducedMotion })
  const visible = loaded && (reducedMotion || isRevealed('cockpit'))

  return (
    <section
      ref={getRef('cockpit')}
      className={`motion-reveal relative isolate min-h-[32rem] overflow-hidden border-y border-chalk-line/15 bg-blueprint-ink px-6 py-20 md:px-16 ${visible ? 'is-revealed' : ''}`}
    >
      <DecorativeGrid />
      <CockpitFrame />
      <OptionalSignalAnimation enabled={visible && !reducedMotion} />
      <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)] lg:items-center">
        <div>
          <p className="section-label">Mission control / scene readiness</p>
          <h2 className="heading-section mt-5 max-w-2xl">A technical view that keeps the next decision clear.</h2>
          <p className="body-dark mt-5 max-w-xl">Review the scene, validate publishing readiness, and move into the workspace without decorative motion competing with product information.</p>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-5">
            {COCKPIT_METRICS.map((metric) => <MetricReadout key={metric.label} metric={metric} />)}
          </div>
          <button type="button" onClick={() => navigate('/register')} className="motion-pressable mt-10 border border-brass bg-brass px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.15em] text-blueprint-ink">
            Inspect workspace
          </button>
        </div>
        <StatusPanel />
      </div>
    </section>
  )
}
