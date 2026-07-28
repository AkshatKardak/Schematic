// Section 4 — How It Works (sticky scroll, 4 stages)
import { useEffect, useRef, useState } from 'react'

const STAGES = [
  {
    num: '01',
    label: 'DESCRIBE',
    body: 'Write your system as plain language stages. No technical syntax required.',
  },
  {
    num: '02',
    label: 'GENERATE',
    body: 'The engine maps stages onto a 3D topology automatically.',
  },
  {
    num: '03',
    label: 'PREVIEW',
    body: 'Navigate your explainer before publishing. Edit freely.',
  },
  {
    num: '04',
    label: 'PUBLISH',
    body: 'Share a link. Embed an iframe. Works anywhere.',
  },
]

export default function HowItWorks() {
  const [active, setActive] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.idx)
            setActive(idx)
          }
        })
      },
      { threshold: 0.55 }
    )

    const stages = container.querySelectorAll('[data-idx]')
    stages.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <section
      id="how-it-works"
      ref={containerRef}
      className="bg-blueprint-ink py-24 md:py-32 px-6 md:px-16 lg:px-32"
    >
      {/* Section label */}
      <p className="section-label mb-10">Process</p>
      <h2 className="heading-section mb-20">How It Works</h2>

      <div className="relative max-w-xl">
        {/* Vertical connector line */}
        <div
          className="absolute left-[1.35rem] top-0 bottom-0 w-px bg-brass/20"
          aria-hidden="true"
        />

        <div className="flex flex-col gap-0">
          {STAGES.map(({ num, label, body }, idx) => {
            const isActive    = active === idx
            const isCompleted = idx < active

            return (
              <div
                key={num}
                data-idx={idx}
                className="relative flex gap-8 pb-20 last:pb-0"
              >
                {/* Stage number dot */}
                <div
                  className={[
                    'relative z-10 flex-shrink-0 w-11 h-11 rounded-sm flex items-center justify-center',
                    'font-mono text-sm font-bold transition-all duration-400',
                    isActive    ? 'bg-brass text-blueprint-ink' : '',
                    isCompleted ? 'bg-brass/20 text-brass' : '',
                    !isActive && !isCompleted ? 'bg-steel-border text-chalk-line/40' : '',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  {num}
                </div>

                {/* Content */}
                <div
                  className={[
                    'pt-2 transition-all duration-400',
                    isActive ? 'opacity-100' : 'opacity-40',
                  ].join(' ')}
                >
                  <h3
                    className="font-display font-bold text-blueprint-paper uppercase tracking-widest text-sm mb-3"
                    aria-live="polite"
                  >
                    {label}
                  </h3>
                  <p className="body-dark max-w-sm">{body}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
