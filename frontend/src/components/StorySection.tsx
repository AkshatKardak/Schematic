// StorySection — cinematic scroll storytelling
// Shown immediately after the hero loader fades.
// Each "chapter" is a full-viewport pinned moment.
// Mobile: stacked vertically. Desktop: sticky left text + right visual.
import { useEffect, useRef, useState } from 'react'

const CHAPTERS = [
  {
    index: '001',
    act: 'The Problem',
    heading: 'You built something real.',
    sub: 'But no one gets it.',
    body:
      'Your product is a pipeline. Data flows between stages, systems talk to each other, decisions cascade. You understand every edge. Your users — investors, engineers, new hires — see a wall of words and give up.',
    visual: 'chaos',
  },
  {
    index: '002',
    act: 'The Attempt',
    heading: 'So you tried to explain it.',
    sub: 'Slides. Diagrams. Videos.',
    body:
      'A Figma diagram that\'s outdated the moment you ship. A loom recording that nobody watches past 90 seconds. A deck with 40 boxes connected by arrows going nowhere. None of it moves. None of it breathes.',
    visual: 'broken',
  },
  {
    index: '003',
    act: 'The Insight',
    heading: 'Systems have rhythm.',
    sub: 'Static formats destroy it.',
    body:
      'When you walk someone through your system in person — you gesture, you sequence, you reveal one stage at a time. That\'s the experience your docs should deliver. Schematic puts that rhythm on the web.',
    visual: 'rhythm',
  },
  {
    index: '004',
    act: 'The Method',
    heading: 'Describe. Generate. Publish.',
    sub: 'Three steps. No engineering.',
    body:
      'Write your process in plain language. Pick the topology that matches your system shape. Publish a link. Your audience scrolls through the system — one stage at a time, exactly the way you\'d walk them through it live.',
    visual: 'flow',
  },
]

export default function StorySection() {
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const [active, setActive] = useState(0)

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.ci))
        })
      },
      { rootMargin: '-35% 0px -35% 0px', threshold: 0 }
    )
    refs.current.forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [])

  return (
    <section id="story" className="bg-blueprint-ink">
      {/* Top border + label */}
      <div className="px-6 md:px-16 lg:px-32 pt-24 pb-0 border-t border-chalk-line/10">
        <div className="flex items-center gap-6 mb-16">
          <p className="section-label">The Story</p>
          <span className="flex-1 h-px bg-chalk-line/10" />
          <p className="label-mono">4 Chapters</p>
        </div>
      </div>

      {/* Two-column layout: sticky visual left, scroll text right */}
      <div className="flex flex-col md:flex-row">

        {/* LEFT — sticky visual panel */}
        <div className="hidden md:block md:w-1/2 lg:w-5/12 relative">
          <div className="sticky top-0 h-screen flex items-center justify-center px-12 lg:px-20">
            <StoryVisual chapter={active} />
          </div>
        </div>

        {/* RIGHT — scrolling chapters */}
        <div className="flex-1 flex flex-col">
          {CHAPTERS.map((ch, i) => (
            <ChapterBlock
              key={ch.index}
              ch={ch}
              idx={i}
              active={active}
              setRef={(el) => { refs.current[i] = el }}
            />
          ))}
          {/* Bottom padding so last chapter can reach center */}
          <div style={{ minHeight: '35vh' }} />
        </div>
      </div>
    </section>
  )
}

/* ─── Chapter block ──────────────────────────────────────────────────────── */
function ChapterBlock({
  ch, idx, active, setRef,
}: {
  ch: typeof CHAPTERS[0]
  idx: number
  active: number
  setRef: (el: HTMLDivElement | null) => void
}) {
  const isActive = active === idx

  return (
    <div
      ref={setRef}
      data-ci={idx}
      style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        padding: 'clamp(2rem, 5vw, 5rem) clamp(1.5rem, 4vw, 4rem)',
      }}
    >
      <div
        style={{
          maxWidth: '520px',
          opacity:    isActive ? 1 : 0.25,
          transform:  isActive ? 'translateY(0)' : 'translateY(8px)',
          transition: 'opacity 600ms cubic-bezier(0.16,1,0.3,1), transform 600ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* Chapter index + act */}
        <div className="flex items-center gap-4 mb-8">
          <p
            className="font-mono"
            style={{ fontSize: '0.625rem', letterSpacing: '0.2em', color: isActive ? '#A67C3D' : 'rgba(201,214,227,0.25)', textTransform: 'uppercase', transition: 'color 400ms' }}
          >
            {ch.index}
          </p>
          <span style={{ width: isActive ? '40px' : '12px', height: '1px', background: isActive ? '#A67C3D' : 'rgba(201,214,227,0.15)', transition: 'width 500ms cubic-bezier(0.16,1,0.3,1), background 400ms' }} />
          <p
            className="font-mono uppercase"
            style={{ fontSize: '0.625rem', letterSpacing: '0.15em', color: 'rgba(201,214,227,0.35)', textTransform: 'uppercase' }}
          >
            {ch.act}
          </p>
        </div>

        {/* Mobile visual */}
        <div className="md:hidden mb-8 flex justify-center">
          <StoryVisual chapter={idx} compact />
        </div>

        {/* Heading */}
        <h2
          className="font-display font-bold text-blueprint-paper uppercase"
          style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.5rem)', lineHeight: 1.05, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}
        >
          {ch.heading}
        </h2>
        <p
          className="font-display font-medium"
          style={{ fontSize: 'clamp(1rem, 1.5vw, 1.25rem)', color: '#A67C3D', marginBottom: '1.5rem', letterSpacing: '-0.01em' }}
        >
          {ch.sub}
        </p>

        {/* Body */}
        <p className="body-dark" style={{ maxWidth: '440px' }}>
          {ch.body}
        </p>
      </div>
    </div>
  )
}

/* ─── Story visual ─────────────────────────────────────────────────────────
   Each chapter gets a unique abstract SVG illustration
   that swaps when the chapter becomes active.
─────────────────────────────────────────────────────────────── */
function StoryVisual({ chapter, compact = false }: { chapter: number; compact?: boolean }) {
  const size = compact ? 240 : 340
  const [prev, setPrev]       = useState(chapter)
  const [fading, setFading]   = useState(false)
  const [cur, setCur]         = useState(chapter)

  useEffect(() => {
    if (chapter === cur) return
    setFading(true)
    const t = setTimeout(() => { setCur(chapter); setPrev(chapter); setFading(false) }, 350)
    return () => clearTimeout(t)
  }, [chapter, cur])

  return (
    <div
      style={{
        width: size, height: size,
        position: 'relative',
        border: '1px solid rgba(201,214,227,0.08)',
        background: 'rgba(48,70,92,0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {/* Corner tick marks */}
      {[['0 0','8 0','0 0','0 8'],['100% 0','calc(100% - 8px) 0','100% 0','100% 8px'],
        ['0 100%','8px 100%','0 100%','0 calc(100% - 8px)'],
        ['100% 100%','calc(100% - 8px) 100%','100% 100%','100% calc(100% - 8px)']
      ].map((_, i) => (
        <div
          key={i}
          aria-hidden="true"
          style={{
            position: 'absolute',
            width: 8, height: 8,
            border: '1px solid rgba(166,124,61,0.4)',
            top:    i < 2 ? -1  : undefined,
            bottom: i >= 2 ? -1 : undefined,
            left:   i % 2 === 0 ? -1 : undefined,
            right:  i % 2 === 1 ? -1 : undefined,
          }}
        />
      ))}

      {/* Chapter number watermark */}
      <p
        aria-hidden="true"
        style={{
          position: 'absolute', top: '12px', left: '16px',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.5625rem', letterSpacing: '0.2em', textTransform: 'uppercase',
          color: 'rgba(166,124,61,0.35)',
        }}
      >
        CH {String(cur + 1).padStart(2, '0')}
      </p>

      {/* SVG */}
      <div
        style={{
          opacity:    fading ? 0 : 1,
          transform:  fading ? 'scale(0.95)' : 'scale(1)',
          transition: 'opacity 350ms cubic-bezier(0.16,1,0.3,1), transform 350ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        <ChapterSVG chapter={cur} size={size * 0.72} />
      </div>
    </div>
  )
}

function ChapterSVG({ chapter, size }: { chapter: number; size: number }) {
  const s = size
  const half = s / 2
  const q    = s / 4

  // Chapter 0 — chaos: scattered disconnected nodes
  if (chapter === 0) return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      {[[q*0.6,q*0.8],[q*1.8,q*0.5],[q*3.2,q*1.1],[q*0.4,q*2.4],[q*2.8,q*2.8],[q*1.2,q*3.5],[q*3.4,q*3.2]]
        .map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={4}
            fill="none" stroke="rgba(201,214,227,0.25)" strokeWidth="1"
          />
        ))}
      {/* X marks */}
      {[[q*1.0,q*1.6],[q*2.5,q*1.8],[q*1.8,q*2.6]].map(([cx,cy],i) => (
        <g key={i}>
          <line x1={cx-5} y1={cy-5} x2={cx+5} y2={cy+5} stroke="rgba(181,82,57,0.5)" strokeWidth="1" />
          <line x1={cx+5} y1={cy-5} x2={cx-5} y2={cy+5} stroke="rgba(181,82,57,0.5)" strokeWidth="1" />
        </g>
      ))}
    </svg>
  )

  // Chapter 1 — broken: partial connections, red dashes
  if (chapter === 1) return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      <line x1={q*0.8} y1={q*1.2} x2={q*1.8} y2={q*1.2} stroke="rgba(201,214,227,0.2)" strokeWidth="1" strokeDasharray="4 4"/>
      <line x1={q*2.2} y1={q*1.2} x2={q*3.2} y2={q*2.0} stroke="rgba(181,82,57,0.4)" strokeWidth="1" strokeDasharray="3 5"/>
      <line x1={q*1.0} y1={q*2.4} x2={q*2.4} y2={q*3.2} stroke="rgba(201,214,227,0.15)" strokeWidth="1" strokeDasharray="2 6"/>
      {[[q*0.8,q*1.2],[q*1.8,q*1.2],[q*3.2,q*2.0],[q*1.0,q*2.4],[q*2.4,q*3.2]].map(([cx,cy],i) => (
        <circle key={i} cx={cx} cy={cy} r={5}
          fill="rgba(14,34,56,0.8)" stroke={i===2?"rgba(181,82,57,0.6)":"rgba(201,214,227,0.25)"} strokeWidth="1"
        />
      ))}
      {/* ? mark in center */}
      <text x={half} y={half+5} textAnchor="middle"
        fontFamily="'JetBrains Mono', monospace" fontSize="18" fill="rgba(201,214,227,0.2)"
      >?</text>
    </svg>
  )

  // Chapter 2 — rhythm: sine wave + evenly-spaced nodes
  if (chapter === 2) return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      {/* sine-like path */}
      <path
        d={`M ${q*0.4} ${half} C ${q*0.9} ${half-q*0.8}, ${q*1.5} ${half+q*0.8}, ${q*2.0} ${half}
            C ${q*2.5} ${half-q*0.8}, ${q*3.1} ${half+q*0.8}, ${q*3.6} ${half}`}
        fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1.5"
      />
      {[q*0.4,q*1.2,q*2.0,q*2.8,q*3.6].map((cx,i) => (
        <circle key={i} cx={cx} cy={half} r={5}
          fill="rgba(14,34,56,0.9)" stroke="#A67C3D" strokeWidth="1"
        />
      ))}
      {/* vertical timing lines */}
      {[q*1.2,q*2.0,q*2.8].map((cx,i) => (
        <line key={i} x1={cx} y1={half-q*1.2} x2={cx} y2={half+q*1.2}
          stroke="rgba(201,214,227,0.08)" strokeWidth="1" strokeDasharray="2 4"
        />
      ))}
    </svg>
  )

  // Chapter 3 — flow: left-to-right linear pipeline
  if (chapter === 3) return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      {/* Connector line */}
      <line x1={q*0.5} y1={half} x2={q*3.5} y2={half} stroke="rgba(166,124,61,0.4)" strokeWidth="1" />
      {/* Nodes */}
      {[q*0.5,q*1.25,q*2.0,q*2.75,q*3.5].map((cx,i) => (
        <g key={i}>
          <circle cx={cx} cy={half} r={7}
            fill="rgba(14,34,56,0.9)" stroke="#C9D6E3" strokeWidth="1"
          />
          {i === 2 && <circle cx={cx} cy={half} r={3} fill="#A67C3D" />}
        </g>
      ))}
      {/* Labels */}
      {['01','02','03','04','05'].map((n,i) => (
        <text key={i}
          x={[q*0.5,q*1.25,q*2.0,q*2.75,q*3.5][i]} y={half+22}
          textAnchor="middle"
          fontFamily="'JetBrains Mono', monospace" fontSize="7"
          fill="rgba(201,214,227,0.3)" letterSpacing="1"
        >{n}</text>
      ))}
      {/* Arrow */}
      <polyline points={`${q*3.3} ${half-5} ${q*3.5} ${half} ${q*3.3} ${half+5}`}
        fill="none" stroke="rgba(166,124,61,0.6)" strokeWidth="1"
      />
    </svg>
  )

  return null
}
