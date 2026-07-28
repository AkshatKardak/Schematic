// Loader v3 — cinematic multi-status reveal
//
// Layout:
//   Full-screen dark panel
//   ├── Corner brackets (scale in)
//   ├── Large wordmark (SCH/EMATIC) slices up
//   ├── Tagline typewriter
//   ├── Sequential status lines (like a boot sequence)
//   ├── Progress bar (rAF-driven, brass)
//   └── Exit: whole panel fades + scales up slightly
import { useEffect, useState } from 'react'

// Sequential status lines — tells the story of what's loading
const STATUS_SEQUENCE = [
  { label: 'Parsing topology engine',        done: false },
  { label: 'Loading 3D cockpit environment', done: false },
  { label: 'Calibrating node graph',         done: false },
  { label: 'Ready',                          done: false },
]

export default function Loader({ onDone }: { onDone: () => void }) {
  const [phase,       setPhase]       = useState(0)      // 0=brackets 1=wordmark 2=status 3=bar 4=exit
  const [barW,        setBarW]        = useState(0)
  const [statusIdx,   setStatusIdx]   = useState(-1)     // which line is currently active
  const [doneLines,   setDoneLines]   = useState<boolean[]>(STATUS_SEQUENCE.map(() => false))
  const [tagTyped,    setTagTyped]    = useState('')
  const [exiting,     setExiting]     = useState(false)

  const TAGLINE = 'Product Explainer Engine'

  useEffect(() => {
    // Phase timeline
    const t0 = setTimeout(() => setPhase(1), 400)    // wordmark
    const t1 = setTimeout(() => setPhase(2), 850)    // status lines start
    const t2 = setTimeout(() => setPhase(3), 1000)   // bar starts
    const t3 = setTimeout(() => setExiting(true), 2600)
    const t4 = setTimeout(() => onDone(), 3300)
    return () => [t0,t1,t2,t3,t4].forEach(clearTimeout)
  }, [])

  // Typewriter tagline
  useEffect(() => {
    if (phase < 1) return
    let i = 0
    const id = setInterval(() => {
      i++; setTagTyped(TAGLINE.slice(0, i))
      if (i >= TAGLINE.length) clearInterval(id)
    }, 30)
    return () => clearInterval(id)
  }, [phase])

  // Sequential status lines
  useEffect(() => {
    if (phase < 2) return
    let current = 0
    const step = () => {
      setStatusIdx(current)
      setTimeout(() => {
        setDoneLines(prev => { const n = [...prev]; n[current] = true; return n })
        current++
        if (current < STATUS_SEQUENCE.length) setTimeout(step, 280)
      }, 320)
    }
    step()
  }, [phase])

  // Progress bar
  useEffect(() => {
    if (phase < 3) return
    let frame: number, start: number | null = null
    const duration = 1400
    const tick = (now: number) => {
      if (!start) start = now
      const pct = Math.min(1, (now - start) / duration)
      setBarW(pct * 100)
      if (pct < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: '#060e18',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        opacity:   exiting ? 0 : 1,
        transform: exiting ? 'scale(1.04)' : 'scale(1)',
        transition: exiting ? 'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)' : 'none',
        pointerEvents: exiting ? 'none' : 'auto',
      }}
    >
      {/* Blueprint grid */}
      <svg aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.03 }}>
        <defs>
          <pattern id="ldr-grid" width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#C9D6E3" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#ldr-grid)" />
      </svg>

      {/* Corner brackets */}
      <CornerBrackets visible={phase >= 0} />

      {/* Centre block */}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '340px' }}>

        {/* Eyebrow */}
        <p style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.5rem', letterSpacing: '0.28em', textTransform: 'uppercase',
          color: 'rgba(166,124,61,0.5)', marginBottom: '1rem',
          opacity: phase >= 1 ? 1 : 0, transition: 'opacity 600ms 200ms',
        }}>Est. 2026</p>

        {/* Large wordmark */}
        <div style={{ overflow: 'hidden', marginBottom: '0.5rem' }}>
          <h1 style={{
            fontFamily: "'Space Grotesk', system-ui, sans-serif",
            fontWeight: 800,
            fontSize: 'clamp(2.5rem, 8vw, 4rem)',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            lineHeight: 1,
            color: '#F4F2EC',
            transform: phase >= 1 ? 'translateY(0)' : 'translateY(115%)',
            opacity:   phase >= 1 ? 1 : 0,
            transition: 'transform 800ms cubic-bezier(0.16,1,0.3,1), opacity 500ms',
            margin: 0,
          }}>
            <span style={{ color: '#A67C3D' }}>SCH</span>EMATIC
          </h1>
        </div>

        {/* Tagline typewriter */}
        <p style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.5625rem', letterSpacing: '0.2em',
          textTransform: 'uppercase', color: 'rgba(201,214,227,0.3)',
          marginBottom: '2.5rem', minHeight: '1em',
        }}>
          {tagTyped}<span style={{ opacity: statusIdx >= STATUS_SEQUENCE.length - 1 ? 0 : 1, transition: 'opacity 200ms' }}>|</span>
        </p>

        {/* Status lines (boot sequence) */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '1.5rem' }}>
          {STATUS_SEQUENCE.map((s, i) => (
            <div
              key={i}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                opacity: statusIdx >= i ? 1 : 0,
                transform: statusIdx >= i ? 'translateX(0)' : 'translateX(-8px)',
                transition: `opacity 300ms, transform 300ms`,
              }}
            >
              {/* Status dot */}
              <div style={{
                width: 5, height: 5, borderRadius: '50%', flexShrink: 0,
                background: doneLines[i] ? '#6E8B5C' : '#A67C3D',
                boxShadow: doneLines[i] ? '0 0 6px #6E8B5C' : '0 0 6px #A67C3D',
                transition: 'background 300ms, box-shadow 300ms',
              }} />
              <p style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.5625rem', letterSpacing: '0.1em',
                color: doneLines[i] ? 'rgba(110,139,92,0.9)' : 'rgba(201,214,227,0.45)',
                transition: 'color 300ms',
              }}>
                {doneLines[i] ? '✓ ' : '› '}{s.label}
              </p>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div style={{ width: '100%', height: '1px', background: 'rgba(201,214,227,0.08)', marginBottom: '0.6rem', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: `${barW}%`, background: '#A67C3D', transition: 'none' }} />
        </div>

        {/* Pct + note */}
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.5rem', letterSpacing: '0.12em', color: 'rgba(166,124,61,0.6)' }}>
            {Math.round(barW)}%
          </p>
          <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.5rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(201,214,227,0.18)' }}>
            Schematic v1.0
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Corner brackets ──────────────────────────────────────────────────────────
function CornerBrackets({ visible }: { visible: boolean }) {
  const size = 28, gap = 200
  const corners = [
    { style: { top: `calc(50% - ${gap}px)`, left: `calc(50% - ${gap}px)`, transform: 'translate(-100%,-100%)' }, borders: { borderTop: '1px solid rgba(166,124,61,0.4)', borderLeft: '1px solid rgba(166,124,61,0.4)' } },
    { style: { top: `calc(50% - ${gap}px)`, left: `calc(50% + ${gap}px)`, transform: 'translate(0,-100%)' },    borders: { borderTop: '1px solid rgba(166,124,61,0.4)', borderRight: '1px solid rgba(166,124,61,0.4)' } },
    { style: { top: `calc(50% + ${gap}px)`, left: `calc(50% - ${gap}px)`, transform: 'translate(-100%,0)' },    borders: { borderBottom: '1px solid rgba(166,124,61,0.4)', borderLeft: '1px solid rgba(166,124,61,0.4)' } },
    { style: { top: `calc(50% + ${gap}px)`, left: `calc(50% + ${gap}px)` },                                     borders: { borderBottom: '1px solid rgba(166,124,61,0.4)', borderRight: '1px solid rgba(166,124,61,0.4)' } },
  ] as const
  return (
    <>
      {corners.map((c, i) => (
        <div key={i} style={{
          position: 'absolute', width: size, height: size,
          ...c.style, ...(c.borders as React.CSSProperties),
          opacity:    visible ? 1 : 0,
          transform:  `${(c.style as React.CSSProperties).transform ?? ''} scale(${visible ? 1 : 0.3})`,
          transition: `opacity 500ms ${i * 70}ms cubic-bezier(0.16,1,0.3,1), transform 500ms ${i * 70}ms cubic-bezier(0.16,1,0.3,1)`,
        }} />
      ))}
    </>
  )
}
