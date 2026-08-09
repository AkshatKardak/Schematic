import { useEffect, useState } from 'react'
import { useSpatialPointer } from '../lib/useSpatialPointer'

const STATUS_SEQUENCE = [
  { label: 'Initialising node topology resolver' },
  { label: 'Mounting 3D schematic environment'  },
  { label: 'Calibrating connector-line engine'  },
  { label: 'Binding scroll -> camera path'        },
  { label: 'Schematic ready — begin scroll'      },
]

export default function Loader({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState(0)
  const [barW, setBarW] = useState(0)
  const [statusIdx, setStatusIdx] = useState(-1)
  const [doneLines, setDoneLines] = useState<boolean[]>(STATUS_SEQUENCE.map(() => false))
  const [tagTyped, setTagTyped] = useState('')
  const [exiting, setExiting] = useState(false)

  const { rotateX, rotateY, px, py } = useSpatialPointer(0.08)

  const TAGLINE = 'Turn your workflow into a story people scroll through.'

  useEffect(() => {
    const t0 = setTimeout(() => setPhase(1), 350)
    const t1 = setTimeout(() => setPhase(2), 820)
    const t2 = setTimeout(() => setPhase(3), 980)
    const t3 = setTimeout(() => setExiting(true), 3000)
    const t4 = setTimeout(() => onDone(), 3700)
    return () => [t0, t1, t2, t3, t4].forEach(clearTimeout)
  }, [onDone])

  useEffect(() => {
    if (phase < 1) return
    let i = 0
    const id = setInterval(() => {
      i++
      setTagTyped(TAGLINE.slice(0, i))
      if (i >= TAGLINE.length) clearInterval(id)
    }, 22)
    return () => clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase < 2) return
    let current = 0
    const step = () => {
      setStatusIdx(current)
      setTimeout(() => {
        setDoneLines((prev) => {
          const n = [...prev]
          n[current] = true
          return n
        })
        current++
        if (current < STATUS_SEQUENCE.length) setTimeout(step, 240)
      }, 300)
    }
    step()
  }, [phase])

  useEffect(() => {
    if (phase < 3) return
    let frame: number
    let start: number | null = null
    const duration = 1600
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
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#060e18',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        perspective: '1000px',
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'scale(1.035)' : 'scale(1)',
        transition: exiting
          ? 'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)'
          : 'none',
        pointerEvents: exiting ? 'none' : 'auto',
      }}
    >
      {/* Background Grid with Parallax Offset */}
      <svg
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '-50px',
          width: 'calc(100% + 100px)',
          height: 'calc(100% + 100px)',
          opacity: 0.04,
          transform: `translate3d(${px * 20}px, ${py * 20}px, 0)`,
          transition: 'transform 0.1s ease-out',
        }}
      >
        <defs>
          <pattern id="ldr-grid" width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#C9D6E3" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#ldr-grid)" />
      </svg>

      <CornerBrackets visible={phase >= 0} />

      {/* 3D Spatial Tilt Container */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: 'min(380px, 90vw)',
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(30px)`,
          transition: 'transform 0.1s ease-out',
          transformStyle: 'preserve-3d',
        }}
      >
        <p
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.5rem',
            letterSpacing: '0.3em',
            textTransform: 'uppercase',
            color: 'rgba(166,124,61,0.6)',
            marginBottom: '1rem',
            opacity: phase >= 1 ? 1 : 0,
            transition: 'opacity 600ms 200ms',
          }}
        >
          SPATIAL_PERSPECTIVE // AR/VR READY // v2.4
        </p>

        <img
          src="/Fav.png"
          alt="Schematic Icon"
          style={{
            width: '48px',
            height: '48px',
            objectFit: 'contain',
            marginBottom: '0.75rem',
            opacity: phase >= 1 ? 1 : 0,
            transform: phase >= 1 ? 'scale(1)' : 'scale(0.8)',
            transition: 'opacity 600ms, transform 600ms',
          }}
        />

        <div style={{ overflow: 'hidden', marginBottom: '0.5rem' }}>
          <h1
            style={{
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              fontWeight: 800,
              fontSize: 'clamp(2.6rem, 8vw, 4.2rem)',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              lineHeight: 1,
              color: '#F4F2EC',
              transform: phase >= 1 ? 'translateY(0)' : 'translateY(115%)',
              opacity: phase >= 1 ? 1 : 0,
              transition: 'transform 820ms cubic-bezier(0.16,1,0.3,1), opacity 500ms',
              margin: 0,
            }}
          >
            <span style={{ color: '#A67C3D' }}>SCH</span>EMATIC
          </h1>
        </div>

        <p
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.55rem',
            letterSpacing: '0.14em',
            color: 'rgba(201,214,227,0.4)',
            marginBottom: '2.5rem',
            minHeight: '1.4em',
            textAlign: 'center',
            maxWidth: '34ch',
          }}
        >
          {tagTyped}
          <span style={{ opacity: statusIdx >= STATUS_SEQUENCE.length - 1 ? 0 : 1 }}>|</span>
        </p>

        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '7px',
            marginBottom: '1.6rem',
          }}
        >
          {STATUS_SEQUENCE.map((s, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                opacity: statusIdx >= i ? 1 : 0,
                transform: statusIdx >= i ? 'translateX(0)' : 'translateX(-10px)',
                transition: 'opacity 300ms, transform 300ms',
              }}
            >
              <div
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  flexShrink: 0,
                  background: doneLines[i] ? '#6E8B5C' : '#A67C3D',
                  boxShadow: doneLines[i] ? '0 0 7px rgba(110,139,92,0.9)' : '0 0 7px rgba(166,124,61,0.8)',
                }}
              />
              <p
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.56rem',
                  letterSpacing: '0.1em',
                  color: doneLines[i] ? 'rgba(110,139,92,0.85)' : 'rgba(201,214,227,0.4)',
                }}
              >
                {doneLines[i] ? '✓ ' : '› '}{s.label}
              </p>
            </div>
          ))}
        </div>

        <div
          style={{
            width: '100%',
            height: '1px',
            background: 'rgba(201,214,227,0.07)',
            marginBottom: '0.65rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              bottom: 0,
              width: `${barW}%`,
              background: '#A67C3D',
            }}
          />
        </div>

        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.5rem',
              letterSpacing: '0.14em',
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
              color: 'rgba(201,214,227,0.3)',
            }}
          >
            SCHEMATIC // 3D CANVAS ENGINE
          </p>
        </div>
      </div>
    </div>
  )
}

function CornerBrackets({ visible }: { visible: boolean }) {
  const size = 26
  const gap = 190
  const corners = [
    {
      style: { top: `calc(50% - ${gap}px)`, left: `calc(50% - ${gap}px)`, transform: 'translate(-100%,-100%)' },
      borders: { borderTop: '1px solid rgba(166,124,61,0.4)', borderLeft: '1px solid rgba(166,124,61,0.4)' },
    },
    {
      style: { top: `calc(50% - ${gap}px)`, left: `calc(50% + ${gap}px)`, transform: 'translate(0,-100%)' },
      borders: { borderTop: '1px solid rgba(166,124,61,0.4)', borderRight: '1px solid rgba(166,124,61,0.4)' },
    },
    {
      style: { top: `calc(50% + ${gap}px)`, left: `calc(50% - ${gap}px)`, transform: 'translate(-100%,0)' },
      borders: { borderBottom: '1px solid rgba(166,124,61,0.4)', borderLeft: '1px solid rgba(166,124,61,0.4)' },
    },
    {
      style: { top: `calc(50% + ${gap}px)`, left: `calc(50% + ${gap}px)` },
      borders: { borderBottom: '1px solid rgba(166,124,61,0.4)', borderRight: '1px solid rgba(166,124,61,0.4)' },
    },
  ] as const

  return (
    <>
      {corners.map((c, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            ...(c.style as React.CSSProperties),
            ...(c.borders as React.CSSProperties),
            opacity: visible ? 1 : 0,
            transition: `opacity 500ms ${i * 70}ms cubic-bezier(0.16,1,0.3,1)`,
          }}
        />
      ))}
    </>
  )
}
