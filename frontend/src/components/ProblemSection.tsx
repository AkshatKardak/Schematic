// Section 3 — The Problem
// Sazabi inspiration: each failure block is a full-height "statement",
// brass rule draws in from left, text fades in with translateX.
import { useEffect, useRef, useState } from 'react'

const PROBLEMS = [
  {
    rule: 'Why screenshots fail',
    body: 'A static image cannot show sequence, causality, or scale.',
  },
  {
    rule: 'Why slides fail',
    body: 'Bullet points cannot convey interdependence.',
  },
  {
    rule: 'Why diagrams fail',
    body: '2D boxes cannot communicate depth or flow.',
  },
  {
    rule: 'What systems deserve',
    body: 'Interactive. Navigable. Spatial. Honest.',
  },
]

export default function ProblemSection() {
  const refs    = useRef<(HTMLDivElement | null)[]>([])
  const [visible, setVisible] = useState<boolean[]>(PROBLEMS.map(() => false))

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const i = Number((e.target as HTMLElement).dataset.pi)
          if (e.isIntersecting) setVisible((v) => { const n = [...v]; n[i] = true; return n })
        })
      },
      { threshold: 0.3 }
    )
    refs.current.forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [])

  return (
    <section
      id="problem"
      className="bg-blueprint-paper border-t border-graphite-text/10 py-24 md:py-36 px-6 md:px-16 lg:px-32"
    >
      {/* Section header */}
      <div className="flex items-center gap-6 mb-16">
        <p
          className="font-mono uppercase whitespace-nowrap"
          style={{ fontSize: '0.6875rem', color: '#6C7785', letterSpacing: '0.18em' }}
        >
          Context
        </p>
        <span className="flex-1 h-px bg-graphite-text/10" />
      </div>

      <h2
        className="font-display font-bold text-graphite-text uppercase mb-24"
        style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', lineHeight: 1.05, letterSpacing: '-0.015em' }}
      >
        Technical systems<br />
        deserve better than slides.
      </h2>

      {/* Failure blocks */}
      <div className="flex flex-col gap-0 max-w-3xl">
        {PROBLEMS.map(({ rule, body }, i) => (
          <div
            key={rule}
            ref={(el) => { refs.current[i] = el }}
            data-pi={i}
            className="border-t border-graphite-text/10 py-10 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 md:gap-16"
          >
            {/* Rule label with animated brass line */}
            <div className="flex items-center gap-3">
              <div
                style={{
                  height: '1px',
                  width: visible[i] ? '32px' : '0px',
                  background: '#A67C3D',
                  flexShrink: 0,
                  transition: `width 500ms ${i * 80}ms cubic-bezier(0.25,0.46,0.45,0.94)`,
                }}
              />
              <p
                className="font-mono uppercase"
                style={{
                  fontSize: '0.6875rem',
                  letterSpacing: '0.14em',
                  color: '#6C7785',
                  opacity:    visible[i] ? 1 : 0,
                  transition: `opacity 500ms ${i * 80 + 200}ms`,
                }}
              >
                {rule}
              </p>
            </div>

            {/* Statement */}
            <p
              className="font-display font-bold text-graphite-text"
              style={{
                fontSize: 'clamp(1.125rem, 2vw, 1.5rem)',
                lineHeight: 1.25,
                opacity:    visible[i] ? 1 : 0,
                transform:  visible[i] ? 'translateX(0)' : 'translateX(-20px)',
                transition: `opacity 600ms ${i * 80 + 100}ms cubic-bezier(0.16,1,0.3,1),
                             transform 600ms ${i * 80 + 100}ms cubic-bezier(0.16,1,0.3,1)`,
              }}
            >
              {body}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
