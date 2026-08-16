import { memo } from 'react'
import { useIntersectionReveal } from '../hooks/useIntersectionReveal'
import useReducedMotion from '../hooks/useReducedMotion'
import { STORY_STEPS, type StoryStep, type StoryVisual } from '../lib/story'

interface StoryCardProps {
  step: StoryStep
  revealed: boolean
  getRef: (id: string) => (element: HTMLElement | null) => void
}

const StoryCard = memo(function StoryCard({ step, revealed, getRef }: StoryCardProps) {
  return (
    <article
      ref={getRef(step.id)}
      className={`motion-reveal content-visibility-auto grid gap-6 border border-chalk-line/15 bg-blueprint-ink/75 p-6 md:grid-cols-[minmax(0,1fr)_152px] md:p-8 ${revealed ? 'is-revealed' : ''}`}
    >
      <div>
        <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-brass">{step.eyebrow}</p>
        <h3 className="mt-3 font-display text-2xl font-bold leading-tight tracking-tight text-blueprint-paper md:text-3xl">{step.title}</h3>
        <p className="mt-4 max-w-prose font-body text-base leading-relaxed text-chalk-line/75">{step.description}</p>
        {step.metric && <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-signal-cyan">{step.metric}</p>}
      </div>
      <StoryDiagram visual={step.visual} />
    </article>
  )
})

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
    <div className="grid min-h-32 place-items-center border border-chalk-line/10 bg-blueprint-ink/40 p-3" aria-hidden="true">
      <svg viewBox="0 0 152 108" className="h-auto w-full max-w-36" fill="none">
        {lines[visual].map((path) => <path key={path} d={path} stroke="rgba(166,124,61,0.72)" strokeWidth="1.5" />)}
        {nodes.map(([x, y], index) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#060e18" stroke={index === 2 ? '#4cb8c4' : '#c9d6e3'} strokeWidth="1.5" />)}
      </svg>
    </div>
  )
}

export default function StorySection() {
  const reducedMotion = useReducedMotion()
  const { getRef, isRevealed } = useIntersectionReveal<HTMLElement>({ disabled: reducedMotion })

  return (
    <section id="story" className="border-t border-chalk-line/10 bg-blueprint-ink px-6 py-24 md:px-16 md:py-32 lg:px-32">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 flex items-center gap-6">
          <p className="section-label">System story</p>
          <span className="h-px flex-1 bg-chalk-line/15" />
          <p className="label-mono">06 steps</p>
        </div>
        <div className="mb-12 max-w-3xl">
          <h2 className="heading-section">One clear system narrative.</h2>
          <p className="body-dark mt-5">Every section explains a causal part of the product journey. The content is complete before any reveal animation runs.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {STORY_STEPS.map((step) => (
            <StoryCard key={step.id} step={step} revealed={isRevealed(step.id)} getRef={getRef} />
          ))}
        </div>
      </div>
    </section>
  )
}
