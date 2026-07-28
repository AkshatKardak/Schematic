// Section 3 — The Problem
export default function ProblemSection() {
  const problems = [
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

  return (
    <section
      id="problem"
      className="bg-blueprint-paper py-32 md:py-40 px-6 md:px-16 lg:px-32"
    >
      {/* Context label */}
      <p className="section-label mb-10">Context</p>

      {/* Headline */}
      <h2
        className="font-display font-bold text-graphite-text uppercase tracking-tight mb-16"
        style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', lineHeight: '1.1' }}
      >
        Technical systems<br />
        deserve better than slides.
      </h2>

      {/* Failure blocks */}
      <div className="flex flex-col gap-12 max-w-2xl">
        {problems.map(({ rule, body }) => (
          <div key={rule} className="group">
            {/* Brass rule with label */}
            <div className="flex items-center gap-4 mb-3">
              <span
                className="block h-px flex-1 bg-brass origin-left"
                style={{ animation: 'draw-line 0.6s cubic-bezier(0.25,0.46,0.45,0.94) both' }}
              />
              <span className="font-mono text-xs text-graphite-muted uppercase tracking-widest whitespace-nowrap">
                {rule}
              </span>
            </div>
            {/* Body */}
            <p className="font-body text-graphite-text text-lg leading-snug">
              {body}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
