// Loader — cinematic multi-phase reveal
//
// Phase timeline:
//   0–600ms   : corner brackets draw in from centre
//   600–900ms  : wordmark slices up line by line
//   900–1600ms : progress bar fills (brass)
//   1600–2000ms: sub-label fades + status line types out
//   2200ms      : whole panel fades out, site reveals
//
// Inspired by Sazabi\'s full-screen environment intro with "TAP TO EXPLORE".
import { useEffect, useState } from 'react'

const TAGLINE_CHARS = 'Product Explainer Engine'
const STATUS_CHARS  = 'Initialising 3D scene…'

export default function Loader({ onDone }: { onDone: () => void }) {
  // phase: 0=brackets, 1=wordmark, 2=progress, 3=status, 4=exit
  const [phase,    setPhase]    = useState(0)
  const [barW,     setBarW]     = useState(0)      // 0–100
  const [typed,    setTyped]    = useState('')      // typed status string
  const [tagTyped, setTagTyped] = useState('')      // tagline
  const [exiting,  setExiting]  = useState(false)

  useEffect(() => {
    const t0 = setTimeout(() => setPhase(1), 500)   // brackets done → wordmark
    const t1 = setTimeout(() => setPhase(2), 900)   // progress bar
    const t2 = setTimeout(() => setPhase(3), 1700)  // status line
    const t3 = setTimeout(() => setExiting(true), 2400)
    const t4 = setTimeout(() => onDone(), 3100)
    return () => [t0,t1,t2,t3,t4].forEach(clearTimeout)
  }, [])

  // Animate progress bar once phase >= 2
  useEffect(() => {
    if (phase < 2) return
    let frame: number
    let start: number | null = null
    const duration = 700
    const tick = (now: number) => {
      if (!start) start = now
      const pct = Math.min(1, (now - start) / duration)
      setBarW(pct * 100)
      if (pct < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  // Type out tagline once phase >= 1
  useEffect(() => {
    if (phase < 1) return
    let i = 0
    const id = setInterval(() => {
      i++
      setTagTyped(TAGLINE_CHARS.slice(0, i))
      if (i >= TAGLINE_CHARS.length) clearInterval(id)
    }, 28)
    return () => clearInterval(id)
  }, [phase])

  // Type out status once phase >= 3
  useEffect(() => {
    if (phase < 3) return
    let i = 0
    const id = setInterval(() => {
      i++
      setTyped(STATUS_CHARS.slice(0, i))
      if (i >= STATUS_CHARS.length) clearInterval(id)
    }, 38)
    return () => clearInterval(id)
  }, [phase])

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: '#0E2238',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        // Exit: fade up
        opacity:    exiting ? 0 : 1,
        transform:  exiting ? 'translateY(-8px)' : 'translateY(0)',
        transition: exiting ? 'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)' : 'none',
        pointerEvents: exiting ? 'none' : 'auto',
      }}
    >
      {/* Blueprint grid background */}
      <svg
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.04 }}
      >
        <defs>
          <pattern id="ldr-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#C9D6E3" strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#ldr-grid)" />
      </svg>

      {/* Corner brackets — animate in */}
      <CornerBrackets visible={phase >= 0} />

      {/* Centre content */}
      <div
        style={{
          position: 'relative', zIndex: 1,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: '0',
          width: '280px',
        }}
      >
        {/* Wordmark — slices up */}
        <div style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
          <p
            style={{
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              fontWeight: 700,
              fontSize: '1.5rem',
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: '#F4F2EC',
              transform: phase >= 1 ? 'translateY(0)' : 'translateY(110%)',
              opacity:   phase >= 1 ? 1 : 0,
              transition: 'transform 700ms cubic-bezier(0.16,1,0.3,1), opacity 400ms',
            }}
          >
            <span style={{ color: '#A67C3D' }}>SCH</span>EMATIC
          </p>
        </div>

        {/* Tagline — typewriter */}
        <p
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.5625rem',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: 'rgba(201,214,227,0.35)',
            marginBottom: '2.5rem',
            minHeight: '1em',
          }}
        >
          {tagTyped}<span style={{ opacity: phase >= 3 ? 0 : 1, transition: 'opacity 200ms' }}>|</span>
        </p>

        {/* Progress bar */}
        <div
          style={{
            width: '100%', height: '1px',
            background: 'rgba(201,214,227,0.1)',
            marginBottom: '0.75rem',
            position: 'relative', overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute', top: 0, left: 0, bottom: 0,
              width: `${barW}%`,
              background: '#A67C3D',
              transition: 'none',
            }}
          />
        </div>

        {/* Progress percentage + status */}
        <div
          style={{
            width: '100%', display: 'flex',
            justifyContent: 'space-between', alignItems: 'center',
          }}
        >
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.5rem',
              letterSpacing: '0.15em',
              color: 'rgba(166,124,61,0.7)',
            }}
          >
            {Math.round(barW)}%
          </p>
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.5rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'rgba(201,214,227,0.25)',
              minHeight: '1em',
            }}
          >
            {typed}
          </p>
        </div>

        {/* Tap to explore label (mobile Sazabi cue) */}
        <div
          style={{
            marginTop: '3rem',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
            opacity: phase >= 3 ? 1 : 0,
            transition: 'opacity 600ms 200ms',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <circle cx="10" cy="10" r="9" stroke="rgba(166,124,61,0.4)" strokeWidth="0.75" />
            <circle cx="10" cy="10" r="3" fill="rgba(166,124,61,0.5)" />
          </svg>
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.5rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: 'rgba(201,214,227,0.2)',
            }}
          >
            Tap to explore
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Corner brackets — draw in from centre ────────────────────────────────────
function CornerBrackets({ visible }: { visible: boolean }) {
  // Each bracket is two lines meeting at a corner
  // They animate from 0 length to full via CSS clip/scale
  const size = 24   // px arm length
  const gap  = 180  // distance from centre to inner corner

  const corners: Array<{
    style: React.CSSProperties
    borders: React.CSSProperties
  }> = [
    // top-left
    {
      style: { top: `calc(50% - ${gap}px)`, left: `calc(50% - ${gap}px)`, transform: 'translate(-100%, -100%)' },
      borders: { borderTop: '1px solid rgba(166,124,61,0.5)', borderLeft: '1px solid rgba(166,124,61,0.5)' },
    },
    // top-right
    {
      style: { top: `calc(50% - ${gap}px)`, left: `calc(50% + ${gap}px)`, transform: 'translate(0%, -100%)' },
      borders: { borderTop: '1px solid rgba(166,124,61,0.5)', borderRight: '1px solid rgba(166,124,61,0.5)' },
    },
    // bottom-left
    {
      style: { top: `calc(50% + ${gap}px)`, left: `calc(50% - ${gap}px)`, transform: 'translate(-100%, 0%)' },
      borders: { borderBottom: '1px solid rgba(166,124,61,0.5)', borderLeft: '1px solid rgba(166,124,61,0.5)' },
    },
    // bottom-right
    {
      style: { top: `calc(50% + ${gap}px)`, left: `calc(50% + ${gap}px)` },
      borders: { borderBottom: '1px solid rgba(166,124,61,0.5)', borderRight: '1px solid rgba(166,124,61,0.5)' },
    },
  ]

  return (
    <>
      {corners.map((c, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width:  `${size}px`,
            height: `${size}px`,
            ...c.style,
            ...c.borders,
            opacity:    visible ? 1 : 0,
            transform:  `${c.style.transform ?? ''} scale(${visible ? 1 : 0.4})`,
            transition: `opacity 500ms ${i * 60}ms cubic-bezier(0.16,1,0.3,1),
                         transform 500ms ${i * 60}ms cubic-bezier(0.16,1,0.3,1)`,
          }}
        />
      ))}
    </>
  )
}
