/**
 * EngineHUD.tsx
 * ─────────────────────────────────────────────────────────────
 * Floating HTML overlay that lives on top of the R3F canvas.
 * All elements are driven by scroll progress via scrollAtom.
 * HUD feels like industrial software — coordinate readouts,
 * system labels, packet IDs, latency counters.
 */

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { scrollAtom } from './SchematicEngine'

// ── chapter thresholds (0..1) ──────────────────────────────────
const CHAPTERS = [
  { start: 0.00, end: 0.08, id: 'enter-engine'    },
  { start: 0.08, end: 0.15, id: 'atmosphere'      },
  { start: 0.15, end: 0.30, id: 'assembles'       },
  { start: 0.30, end: 0.42, id: 'enter-node'      },
  { start: 0.42, end: 0.52, id: 'pipeline'        },
  { start: 0.52, end: 0.60, id: 'product'         },
  { start: 0.60, end: 0.72, id: 'worlds'          },
  { start: 0.72, end: 0.80, id: 'presentation'    },
  { start: 0.80, end: 0.88, id: 'analytics'       },
  { start: 0.88, end: 1.00, id: 'pricing'         },
]

function useScrollProgress() {
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf: number
    const loop = () => {
      setP(scrollAtom.progress)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return p
}

function currentChapter(p: number) {
  return CHAPTERS.find(c => p >= c.start && p < c.end) ?? CHAPTERS[CHAPTERS.length - 1]
}

// ── content per chapter ─────────────────────────────────────────
const CHAPTER_CONTENT: Record<string, {
  headline?: string
  sub?: string
  cta?: { label: string; path: string }
  coords?: boolean
  worldLabel?: string
}> = {
  'enter-engine': {},
  'atmosphere': {
    coords: true,
  },
  'assembles': {
    headline: 'A SYSTEM\nIS NOT\nA SCREENSHOT.',
    cta: { label: 'BEGIN BUILDING', path: '/register' },
    coords: true,
  },
  'enter-node': {
    sub: 'ENTERING NODE // API_GATEWAY_01',
    coords: true,
  },
  'pipeline': {
    sub: 'TRACE // VALIDATION → TRANSFORM → DB → RESPONSE',
    coords: true,
  },
  'product': {
    headline: 'DESCRIBE.\nGENERATE.\nPUBLISH.',
    sub: 'Natural language → live topology',
    coords: true,
  },
  'worlds': {
    sub: 'TRAVERSING DOMAINS',
    coords: true,
  },
  'presentation': {
    headline: 'YOUR CUSTOMER\nEXPERIENCES THIS.',
    coords: false,
  },
  'analytics': {
    sub: 'VIEWER ANALYTICS // LIVE REPLAY',
    coords: true,
  },
  'pricing': {
    headline: 'START BUILDING.',
    cta: { label: 'GET STARTED FREE', path: '/register' },
  },
}

// ── coordinate readout ─────────────────────────────────────────
function CoordReadout({ progress }: { progress: number }) {
  const x = (-18 + progress * 36).toFixed(2)
  const y = (4   - progress * 58).toFixed(2)
  const z = (30  - progress * 120).toFixed(2)
  return (
    <div
      style={{
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '0.65rem',
        letterSpacing: '0.12em',
        color: 'rgba(78,203,255,0.55)',
        lineHeight: 1.8,
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <div>X {x}</div>
      <div>Y {y}</div>
      <div>Z {z}</div>
    </div>
  )
}

// ── packet ticker ──────────────────────────────────────────────
function PacketTicker({ active }: { active: boolean }) {
  const [idx, setIdx] = useState(0)
  const packets = [
    'PKT-A3F7  200OK  1.2ms',
    'PKT-B90C  200OK  0.8ms',
    'PKT-C14D  200OK  2.1ms',
    'PKT-D552  200OK  0.6ms',
  ]
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setIdx(i => (i + 1) % packets.length), 900)
    return () => clearInterval(id)
  }, [active])
  return (
    <div
      style={{
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '0.6rem',
        letterSpacing: '0.1em',
        color: 'rgba(78,203,255,0.45)',
        opacity: active ? 1 : 0,
        transition: 'opacity 600ms',
      }}
    >
      {packets[idx]}
    </div>
  )
}

// ── world label (ch6) ──────────────────────────────────────────
const WORLD_LABELS = ['WAREHOUSE', 'MANUFACTURING', 'CLOUD', 'ENERGY', 'CYBERSECURITY']

function WorldLabel({ progress }: { progress: number }) {
  const within = progress > 0.60 && progress < 0.72
  const idx = Math.floor(((progress - 0.60) / 0.12) * WORLD_LABELS.length)
  const label = WORLD_LABELS[Math.min(idx, WORLD_LABELS.length - 1)]
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '14vh',
        left: '50%',
        transform: 'translateX(-50%)',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '0.7rem',
        letterSpacing: '0.35em',
        color: 'rgba(201,214,227,0.5)',
        textTransform: 'uppercase',
        opacity: within ? 1 : 0,
        transition: 'opacity 400ms',
        pointerEvents: 'none',
      }}
    >
      {label}
    </div>
  )
}

// ── pricing overlay (ch9) ──────────────────────────────────────
function PricingOverlay({ progress, navigate }: { progress: number; navigate: (p: string) => void }) {
  const visible = progress >= 0.88
  const plans = [
    { name: 'SOLO',       price: '$0',   note: 'Free forever',     cta: 'Start' },
    { name: 'STUDIO',     price: '$49',  note: 'Per month',        cta: 'Start Trial' },
    { name: 'ENTERPRISE', price: 'Talk', note: 'Custom contracts', cta: 'Contact' },
  ]
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: visible ? 1 : 0,
        transition: 'opacity 800ms',
        pointerEvents: visible ? 'auto' : 'none',
        zIndex: 30,
        background: visible
          ? 'radial-gradient(ellipse at center, rgba(6,14,24,0.92) 0%, rgba(6,14,24,0.98) 100%)'
          : 'transparent',
      }}
    >
      <p
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.65rem',
          letterSpacing: '0.3em',
          color: '#A67C3D',
          marginBottom: '2rem',
        }}
      >
        SCHEMATIC // PRICING
      </p>
      <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        {plans.map((plan, i) => (
          <div
            key={plan.name}
            style={{
              border: i === 1 ? '1px solid rgba(166,124,61,0.6)' : '1px solid rgba(30,107,140,0.4)',
              padding: '2rem 2.5rem',
              minWidth: 200,
              textAlign: 'center',
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0)' : 'translateY(20px)',
              transition: `opacity 700ms ${i * 120}ms, transform 700ms ${i * 120}ms cubic-bezier(0.16,1,0.3,1)`,
              background: i === 1 ? 'rgba(166,124,61,0.06)' : 'rgba(13,38,64,0.4)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <p
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.6rem',
                letterSpacing: '0.25em',
                color: 'rgba(201,214,227,0.5)',
                marginBottom: '0.75rem',
              }}
            >{plan.name}</p>
            <p
              style={{
                fontFamily: "'Space Grotesk', system-ui, sans-serif",
                fontWeight: 800,
                fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
                color: i === 1 ? '#A67C3D' : '#C9D6E3',
                lineHeight: 1,
                marginBottom: '0.4rem',
              }}
            >{plan.price}</p>
            <p
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: '0.75rem',
                color: 'rgba(201,214,227,0.4)',
                marginBottom: '1.5rem',
              }}
            >{plan.note}</p>
            <button
              onClick={() => navigate('/register')}
              style={{
                padding: '0.55rem 1.5rem',
                background: i === 1 ? '#A67C3D' : 'transparent',
                border: `1px solid ${i === 1 ? '#A67C3D' : 'rgba(30,107,140,0.5)'}`,
                color: i === 1 ? '#060E18' : '#C9D6E3',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.65rem',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                transition: 'filter 200ms',
              }}
              onMouseEnter={e => (e.currentTarget.style.filter = 'brightness(1.2)')}
              onMouseLeave={e => (e.currentTarget.style.filter = 'brightness(1)')}
            >
              {plan.cta}
            </button>
          </div>
        ))}
      </div>
      {/* minimal exit footer */}
      <div
        style={{
          position: 'absolute',
          bottom: '3rem',
          display: 'flex',
          gap: '2rem',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.6rem',
          letterSpacing: '0.2em',
          color: 'rgba(201,214,227,0.3)',
        }}
      >
        {['PLATFORM STATUS', 'GITHUB', 'API DOCS', 'ROADMAP'].map(l => (
          <a
            key={l}
            href="#"
            style={{ color: 'inherit', textDecoration: 'none' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'rgba(201,214,227,0.7)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(201,214,227,0.3)')}
          >{l}</a>
        ))}
      </div>
    </div>
  )
}

// ── main HUD ───────────────────────────────────────────────────
export default function EngineHUD() {
  const progress = useScrollProgress()
  const navigate = useNavigate()
  const ch   = currentChapter(progress)
  const data = CHAPTER_CONTENT[ch.id] ?? {}

  const showHeadline = Boolean(data.headline)
  const showSub      = Boolean(data.sub)
  const showCTA      = Boolean(data.cta)
  const showCoords   = Boolean(data.coords)
  const inPipeline   = ch.id === 'pipeline' || ch.id === 'enter-node'

  // top-left: coordinate readout
  // top-right: system label
  // center-upper: headline
  // center-lower: sub
  // center: CTA button
  // bottom-center: chapter label & world label

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10,
        pointerEvents: 'none',
      }}
    >
      {/* ── corner coords */}
      <div
        style={{
          position: 'absolute',
          top: '5rem',
          left: '2rem',
          opacity: showCoords ? 1 : 0,
          transition: 'opacity 600ms',
        }}
      >
        <CoordReadout progress={progress} />
      </div>

      {/* ── top right system label */}
      <div
        style={{
          position: 'absolute',
          top: '5rem',
          right: '2rem',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.6rem',
          letterSpacing: '0.2em',
          color: 'rgba(166,124,61,0.6)',
          textAlign: 'right',
          opacity: progress > 0.05 && progress < 0.88 ? 1 : 0,
          transition: 'opacity 600ms',
        }}
      >
        SCHEMATIC ENGINE v1.0<br />
        <span style={{ color: 'rgba(78,203,255,0.45)' }}>SYS OK</span>
      </div>

      {/* ── packet ticker */}
      <div
        style={{
          position: 'absolute',
          bottom: '4rem',
          right: '2rem',
          pointerEvents: 'none',
        }}
      >
        <PacketTicker active={inPipeline} />
      </div>

      {/* ── center headline */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          paddingTop: '20vh',
          gap: '1.5rem',
        }}
      >
        {showHeadline && (
          <h2
            style={{
              fontFamily: "'Space Grotesk', system-ui, sans-serif",
              fontWeight: 800,
              fontSize: 'clamp(2.8rem, 7vw, 6rem)',
              lineHeight: 0.94,
              letterSpacing: '-0.04em',
              color: '#F4F2EC',
              textTransform: 'uppercase',
              textAlign: 'center',
              maxWidth: 820,
              textShadow: '0 2px 40px rgba(6,14,24,0.98)',
              opacity: showHeadline ? 1 : 0,
              transform: showHeadline ? 'translateY(0)' : 'translateY(16px)',
              transition: 'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)',
              whiteSpace: 'pre-line',
              pointerEvents: 'none',
            }}
          >
            {data.headline}
          </h2>
        )}

        {showSub && (
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.7rem',
              letterSpacing: '0.22em',
              color: 'rgba(201,214,227,0.5)',
              textTransform: 'uppercase',
              opacity: showSub ? 1 : 0,
              transition: 'opacity 500ms 150ms',
              pointerEvents: 'none',
            }}
          >
            {data.sub}
          </p>
        )}

        {showCTA && (
          <button
            onClick={() => navigate(data.cta!.path)}
            style={{
              marginTop: '0.5rem',
              padding: '0.75rem 2.5rem',
              background: '#A67C3D',
              border: 'none',
              color: '#060E18',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.72rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'filter 200ms',
              pointerEvents: 'auto',
              opacity: showCTA ? 1 : 0,
              transform: showCTA ? 'translateY(0)' : 'translateY(12px)',
            }}
            onMouseEnter={e => (e.currentTarget.style.filter = 'brightness(1.18)')}
            onMouseLeave={e => (e.currentTarget.style.filter = 'brightness(1)')}
          >
            {data.cta!.label}
          </button>
        )}
      </div>

      {/* ── world label */}
      <WorldLabel progress={progress} />

      {/* ── chapter progress bar (left edge) */}
      <div
        style={{
          position: 'absolute',
          left: '1.2rem',
          top: '50%',
          transform: 'translateY(-50%)',
          height: '30vh',
          width: 1,
          background: 'rgba(30,107,140,0.2)',
          opacity: progress > 0.05 && progress < 0.88 ? 1 : 0,
          transition: 'opacity 600ms',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: `${progress * 100}%`,
            background: '#1E6B8C',
            transition: 'height 200ms',
          }}
        />
      </div>

      {/* ── pricing overlay */}
      <PricingOverlay progress={progress} navigate={navigate} />
    </div>
  )
}
