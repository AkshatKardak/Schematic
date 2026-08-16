import { useMemo, useRef, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { STORY_STEPS, type StoryStep, type StoryVisual } from '../lib/story'
import { engineProgress, subscribeToEngineProgress, setEngineProgress } from '../lib/engineProgress'

interface StoryRange {
  start: number
  end: number
  step: StoryStep
}

const STORY_RANGES: readonly StoryRange[] = STORY_STEPS.map((step, index) => ({
  start: index / STORY_STEPS.length,
  end: (index + 1) / STORY_STEPS.length,
  step,
}))

function getStoryRange(progress: number): StoryRange {
  return STORY_RANGES.find(({ start, end }) => progress >= start && progress < end) ?? STORY_RANGES[STORY_RANGES.length - 1]
}

/** Keeps React in sync with scroll updates */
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
      // Visible as long as any part of the spacer is in viewport
      const isVisible = rect.bottom > 0 && rect.top < window.innerHeight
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

function StoryDiagram({ visual }: { visual: StoryVisual }) {
  const lines = {
    problem: ['M16 54H56', 'M72 38L108 70', 'M72 70L108 38'],
    input: ['M16 54H60L84 30H136'],
    build: ['M18 60H48L76 32L104 60L132 32'],
    validate: ['M16 54H52L72 34L98 60L136 30'],
    version: ['M16 64H48L76 42L104 64L136 42'],
    present: ['M16 58H56L84 36H136'],
  } as const
  const nodes = visual === 'problem' ? [[16, 54], [72, 38], [72, 70], [128, 54]] : [[16, 54], [56, 54], [84, 36], [136, 36]]

  return (
    <div className="grid min-h-24 place-items-center rounded border border-chalk-line/10 bg-blueprint-ink/60 p-2" aria-hidden="true">
      <svg viewBox="0 0 152 108" className="h-auto w-full max-w-28" fill="none">
        {lines[visual]?.map((path) => <path key={path} d={path} stroke="rgba(166,124,61,0.85)" strokeWidth="2" />)}
        {nodes.map(([x, y], index) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#060e18" stroke={index === 2 ? '#4cb8c4' : '#c9d6e3'} strokeWidth="2" />)}
      </svg>
    </div>
  )
}

export default function EngineHUD() {
  const navigate = useNavigate()
  const progress = useEngineProgress()
  const narrativeVisible = useLandingNarrativeVisible()
  const activeRange = useMemo(() => getStoryRange(progress), [progress])
  const activeIndex = STORY_RANGES.findIndex((range) => range.step.id === activeRange.step.id)

  const isHeroState = progress < 0.04
  const isLast = activeIndex === STORY_RANGES.length - 1

  const scrollToStep = (index: number) => {
    const spacer = document.getElementById('engine-scroll-spacer')
    if (!spacer) return
    const spacerHeight = spacer.offsetHeight
    const targetScroll = (index / STORY_STEPS.length) * spacerHeight + 80
    window.scrollTo({ top: targetScroll, behavior: 'smooth' })
  }

  const scrollNext = () => {
    if (activeIndex < STORY_STEPS.length - 1) {
      scrollToStep(activeIndex + 1)
    } else {
      const productSection = document.getElementById('product')
      if (productSection) {
        productSection.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  const scrollPrev = () => {
    if (activeIndex > 0) {
      scrollToStep(activeIndex - 1)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  if (!narrativeVisible) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-6 md:p-10 select-none">
      {/* ─── Top Header HUD Status ─── */}
      <div className="flex items-center justify-between pointer-events-auto pt-14 md:pt-16">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded border border-chalk-line/15 bg-blueprint-ink/80 px-3 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-signal-cyan animate-pulse" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-brass font-bold">
              3D SPATIAL STORYLINE
            </span>
            <span className="font-mono text-[10px] text-chalk-line/40">·</span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/70">
              STEP {String(activeIndex + 1).padStart(2, '0')} OF {String(STORY_STEPS.length).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Story Stepper Tabs */}
        <div className="hidden lg:flex items-center gap-1.5 rounded border border-chalk-line/15 bg-blueprint-ink/80 p-1 backdrop-blur-md">
          {STORY_STEPS.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => scrollToStep(idx)}
              className={`rounded px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-all ${
                activeIndex === idx
                  ? 'bg-brass text-blueprint-ink font-bold shadow-md'
                  : 'text-chalk-line/60 hover:text-chalk-line hover:bg-chalk-line/5'
              }`}
            >
              0{idx + 1} {s.id}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Center Display: Hero Headline (at start) OR Story Card (during scroll) ─── */}
      <div className="my-auto flex items-center justify-center pointer-events-auto">
        {isHeroState ? (
          /* Hero Intro State */
          <div className="max-w-3xl text-center space-y-6 animate-fade-in">
            <div className="inline-flex items-center gap-2 rounded border border-brass/30 bg-brass/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-brass font-semibold backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-brass animate-ping" />
              <span>INTERACTIVE SYSTEM NARRATIVES</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-6xl md:text-7xl font-bold uppercase tracking-tight text-chalk-line leading-[1.04]">
              Turn complex systems into <span className="text-brass">3D stories</span> people scroll through.
            </h1>

            <p className="font-body text-base sm:text-lg text-chalk-line/80 max-w-2xl mx-auto leading-relaxed">
              Explain product architecture, data pipelines, and workflow topologies through deterministic, scroll-driven 3D scenes.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto btn-brass text-xs py-3.5 px-8 shadow-xl"
              >
                Start Building Free →
              </button>
              <button
                type="button"
                onClick={() => scrollToStep(0)}
                className="w-full sm:w-auto rounded border border-chalk-line/25 bg-blueprint-ink/80 px-6 py-3.5 font-mono text-xs uppercase tracking-widest text-chalk-line hover:border-brass hover:text-brass transition-all backdrop-blur-md"
              >
                Explore Storyline ↓
              </button>
            </div>
          </div>
        ) : (
          /* Active Story Step Card */
          <article className="w-full max-w-2xl rounded border border-chalk-line/20 bg-blueprint-ink/90 p-6 md:p-8 backdrop-blur-xl shadow-2xl animate-fade-in transition-all duration-300">
            <div className="flex items-center justify-between border-b border-chalk-line/15 pb-3 mb-5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-brass" />
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brass font-bold">
                  {activeRange.step.eyebrow}
                </p>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-signal-cyan rounded border border-signal-cyan/20 bg-signal-cyan/5 px-2.5 py-0.5 font-semibold">
                {activeRange.step.metric ?? 'SYSTEM FLOW'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
              <div>
                <h2 className="font-heading text-2xl md:text-3xl font-bold uppercase tracking-tight text-chalk-line leading-tight">
                  {activeRange.step.title}
                </h2>
                <p className="mt-3 font-body text-sm leading-relaxed text-chalk-line/75">
                  {activeRange.step.description}
                </p>
              </div>
              <StoryDiagram visual={activeRange.step.visual} />
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-chalk-line/15 pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={scrollPrev}
                  className="rounded border border-chalk-line/20 bg-blueprint-ink px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-chalk-line/70 hover:text-chalk-line hover:border-chalk-line/40 transition-colors"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  onClick={scrollNext}
                  className="rounded border border-brass/40 bg-brass/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink font-bold transition-all"
                >
                  {isLast ? 'View Product Specs ↓' : 'Next Step →'}
                </button>
              </div>

              {isLast && (
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="btn-brass text-xs py-2 px-4 shadow-md"
                >
                  Start Building Free →
                </button>
              )}
            </div>
          </article>
        )}
      </div>

      {/* ─── Bottom Scroll Guidance Bar ─── */}
      <div className="flex flex-col items-center gap-2 pointer-events-auto pb-2">
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-chalk-line/60">
          <span className="inline-block animate-bounce text-brass">↓</span>
          <span>{isHeroState ? 'SCROLL DOWN TO DIG INTO SYSTEM NARRATIVE' : 'SCROLL TO NAVIGATE 3D TOPOLOGY'}</span>
          <span className="inline-block animate-bounce text-brass">↓</span>
        </div>

        {/* Global Progress Bar */}
        <div className="h-1 w-48 md:w-72 rounded-full bg-chalk-line/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brass to-signal-cyan transition-all duration-150"
            style={{ width: `${Math.max(5, progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}
