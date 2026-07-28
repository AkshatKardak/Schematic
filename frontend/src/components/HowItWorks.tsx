// Section 4 — How It Works
// Sazabi inspiration: sticky pinned panel, stage advances on scroll,
// content fills right side. Uses IntersectionObserver (no GSAP dep).
import { useEffect, useRef, useState } from 'react'

const STAGES = [
  {
    num: '01',
    label: 'DESCRIBE',
    body: 'Write your system as plain language stages. No technical syntax required.',
    detail: 'Just write: "User sends request → API validates → DB writes → Response returns". That\'s your explainer.',
  },
  {
    num: '02',
    label: 'GENERATE',
    body: 'The engine maps stages onto a 3D topology automatically.',
    detail: 'Choose from 8 templates — pipeline, hub-spoke, grid, branching. The graph assembles in real time.',
  },
  {
    num: '03',
    label: 'PREVIEW',
    body: 'Navigate your explainer before publishing. Edit freely.',
    detail: 'Fly through each stage. Adjust camera paths, node labels, edge weights. Everything is live.',
  },
  {
    num: '04',
    label: 'PUBLISH',
    body: 'Share a link. Embed an iframe. Works anywhere.',
    detail: 'One URL. Fully self-contained. Your audience scrolls through the system — no app install needed.',
  },
]

export default function HowItWorks() {
  const [active, setActive] = useState(0)
  const stageRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const idx = Number((e.target as HTMLElement).dataset.idx)
            setActive(idx)
          }
        })
      },
      { rootMargin: '-40% 0px -40% 0px', threshold: 0 }
    )
    stageRefs.current.forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [])

  return (
    <section
      id="how-it-works"
      className="bg-blueprint-ink border-t border-chalk-line/10"
    >
      <div className="px-6 md:px-16 lg:px-32 py-24">
        <p className="section-label mb-8">Process</p>
        <h2
          className="font-display font-bold uppercase text-blueprint-paper mb-24"
          style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)', lineHeight: 1.1, letterSpacing: '-0.01em' }}
        >
          How It Works
        </h2>
      </div>

      {/* Two-column: left sticky panel, right scrolling stages */}
      <div className="flex flex-col md:flex-row min-h-[160vh] relative">

        {/* LEFT — sticky active stage display */}
        <div className="hidden md:flex md:w-1/2 lg:w-5/12">
          <div
            className="sticky top-0 h-screen flex flex-col justify-center px-16 lg:px-32"
          >
            {/* Active stage number — large display */}
            <p
              className="font-mono text-brass"
              style={{
                fontSize: 'clamp(5rem, 12vw, 9rem)',
                lineHeight: 1,
                opacity: 0.12,
                letterSpacing: '-0.04em',
                userSelect: 'none',
                transition: 'opacity 400ms',
              }}
              aria-hidden="true"
            >
              {STAGES[active].num}
            </p>

            <div style={{ marginTop: '-3rem' }}>
              <p
                className="font-mono text-xs text-chalk-line/30 uppercase tracking-widest mb-4"
                style={{ transition: 'all 400ms cubic-bezier(0.16,1,0.3,1)' }}
              >
                {STAGES[active].num} / 04
              </p>
              <h3
                className="font-display font-bold text-blueprint-paper uppercase mb-4"
                key={active}
                style={{
                  fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
                  letterSpacing: '-0.01em',
                  animation: 'fadeSlideUp 500ms cubic-bezier(0.16,1,0.3,1) both',
                }}
              >
                {STAGES[active].label}
              </h3>
              <p
                className="body-dark max-w-xs mb-6"
                key={`body-${active}`}
                style={{ animation: 'fadeSlideUp 500ms 60ms cubic-bezier(0.16,1,0.3,1) both' }}
              >
                {STAGES[active].body}
              </p>
              <p
                className="font-mono text-signal-cyan/60 text-xs leading-relaxed max-w-xs"
                key={`detail-${active}`}
                style={{ animation: 'fadeSlideUp 500ms 120ms cubic-bezier(0.16,1,0.3,1) both' }}
              >
                {STAGES[active].detail}
              </p>
            </div>

            {/* Stage dots */}
            <div className="flex gap-2 mt-10">
              {STAGES.map((_, i) => (
                <button
                  key={i}
                  aria-label={`Go to stage ${i + 1}`}
                  onClick={() => stageRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                  style={{
                    width: i === active ? '24px' : '6px',
                    height: '6px',
                    borderRadius: '3px',
                    background: i === active ? '#A67C3D' : 'rgba(201,214,227,0.2)',
                    transition: 'all 300ms cubic-bezier(0.16,1,0.3,1)',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT — scrolling stage triggers */}
        <div className="flex-1 flex flex-col justify-center py-32 px-6 md:px-16 gap-0">
          {STAGES.map(({ num, label, body, detail }, idx) => (
            <div
              key={num}
              ref={(el) => { stageRefs.current[idx] = el }}
              data-idx={idx}
              style={{ minHeight: '40vh', display: 'flex', alignItems: 'center' }}
            >
              {/* Mobile: show full content inline */}
              <div
                className="md:hidden flex flex-col gap-3"
                style={{
                  opacity:    active === idx ? 1 : 0.3,
                  transition: 'opacity 400ms',
                }}
              >
                <p className="font-mono text-xs text-brass uppercase tracking-widest">{num}</p>
                <h3 className="font-display font-bold text-blueprint-paper text-xl uppercase">{label}</h3>
                <p className="body-dark">{body}</p>
                <p className="font-mono text-signal-cyan/60 text-xs leading-relaxed">{detail}</p>
              </div>

              {/* Desktop: just a large number as scroll anchor */}
              <div
                className="hidden md:flex items-center gap-8 w-full"
                style={{
                  opacity:    active === idx ? 1 : 0.15,
                  transition: 'opacity 400ms',
                }}
              >
                <span
                  className="font-mono font-bold text-chalk-line/20"
                  style={{ fontSize: 'clamp(4rem, 8vw, 6rem)', lineHeight: 1, userSelect: 'none' }}
                >
                  {num}
                </span>
                <div
                  style={{
                    width: active === idx ? '64px' : '16px',
                    height: '1px',
                    background: '#A67C3D',
                    transition: 'width 400ms cubic-bezier(0.16,1,0.3,1)',
                  }}
                />
                <span
                  className="font-display font-bold uppercase text-chalk-line/30 tracking-widest text-sm"
                >
                  {label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Keyframe for left panel swap animation */}
      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </section>
  )
}
