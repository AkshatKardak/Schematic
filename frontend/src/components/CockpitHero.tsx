// CockpitHero — Sazabi-inspired immersive cockpit environment
//
// What this builds:
//   - Full-screen "looking out from inside" cockpit frame using CSS perspective
//   - Mouse move → entire environment rotates like turning your head (parallax layers at diff speeds)
//   - Gyroscope on mobile (same effect)
//   - Scroll → story chapters fade in one at a time INSIDE the environment
//   - Each chapter is pinned to viewport and transitions with the cockpit
//
import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

// Story told entirely inside the cockpit as user scrolls
const CHAPTERS = [
  {
    tag:     'THE PROBLEM',
    heading: 'You built something real.',
    body:    'But no one gets it. Your product is a pipeline — data flows, systems talk, decisions cascade. Explaining it breaks every format you try.',
    cta:     null,
  },
  {
    tag:     'THE TOOLS',
    heading: 'Slides fail. Diagrams fail. Videos go unwatched.',
    body:    'Static screenshots show nothing. Decks with 40 boxes connected by arrows going nowhere. None of it moves. None of it breathes.',
    cta:     null,
  },
  {
    tag:     'THE INSIGHT',
    heading: 'Systems have rhythm. Static formats destroy it.',
    body:    'When you walk someone through your system in person — you gesture, sequence, reveal. Schematic puts that rhythm on the web.',
    cta:     null,
  },
  {
    tag:     'THE SOLUTION',
    heading: 'Describe. Generate. Publish.',
    body:    'Write in plain language. Pick a topology. Publish a link. Your audience scrolls through the system — one stage at a time.',
    cta:     'Start Building →',
  },
]

const TOTAL_CHAPTERS = CHAPTERS.length

export default function CockpitHero({ loaded }: { loaded: boolean }) {
  const navigate   = useNavigate()
  const sectionRef = useRef<HTMLDivElement>(null)
  const envRef     = useRef<HTMLDivElement>(null)
  const frameRef   = useRef<HTMLDivElement>(null)

  // Current chapter (0 = hero, 1-4 = story)
  const [chapter, setChapter]   = useState(0)
  const [exiting, setExiting]   = useState(false)

  // Live parallax values (smoothed)
  const mouse    = useRef({ x: 0, y: 0 })
  const smoothed = useRef({ x: 0, y: 0 })
  const rafRef   = useRef<number>(0)

  // ── Parallax animation loop ─────────────────────────────────────────────
  const tick = useCallback(() => {
    smoothed.current.x += (mouse.current.x - smoothed.current.x) * 0.055
    smoothed.current.y += (mouse.current.y - smoothed.current.y) * 0.055

    const sx = smoothed.current.x   // -1..1
    const sy = smoothed.current.y   // -1..1

    if (envRef.current) {
      // Environment: full 3D perspective tilt — like a cockpit turning
      envRef.current.style.transform =
        `perspective(900px)
         rotateY(${sx * 12}deg)
         rotateX(${sy * -7}deg)
         scale(1.04)`
    }

    if (frameRef.current) {
      // Cockpit frame moves slightly less (parallax depth difference)
      frameRef.current.style.transform =
        `perspective(1200px)
         rotateY(${sx * 6}deg)
         rotateX(${sy * -4}deg)`
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [])

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [tick])

  // ── Mouse listener ───────────────────────────────────────────────────────
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouse.current.x =  (e.clientX / window.innerWidth  - 0.5) * 2
      mouse.current.y = -(e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  // ── Gyroscope listener (mobile) ──────────────────────────────────────────
  useEffect(() => {
    let granted = false
    const handle = (e: DeviceOrientationEvent) => {
      mouse.current.x =  Math.max(-1, Math.min(1, (e.gamma ?? 0) / 28))
      mouse.current.y = -Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 28))
    }
    const request = async () => {
      const DO = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
      if (typeof DO.requestPermission === 'function') {
        try {
          const r = await DO.requestPermission()
          if (r === 'granted') { granted = true; window.addEventListener('deviceorientation', handle, { passive: true }) }
        } catch (_) {}
      } else {
        granted = true
        window.addEventListener('deviceorientation', handle, { passive: true })
      }
    }
    const onTouch = () => { if (!granted) request(); window.removeEventListener('touchstart', onTouch) }
    window.addEventListener('touchstart', onTouch, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouch)
      window.removeEventListener('deviceorientation', handle)
    }
  }, [])

  // ── Scroll → chapter progression ────────────────────────────────────────
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const onScroll = () => {
      const rect  = el.getBoundingClientRect()
      const total = el.offsetHeight - window.innerHeight
      // scrollProgress 0..1 across pinned section
      const scrolled = Math.max(0, -rect.top)
      const progress = Math.min(1, scrolled / total)
      // 4 equal chapters over the scroll range
      const idx = Math.min(TOTAL_CHAPTERS - 1, Math.floor(progress * TOTAL_CHAPTERS))
      setChapter(idx)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    // Tall scroll container — 500vh gives scroll travel for all chapters
    <div
      ref={sectionRef}
      style={{ height: `${(TOTAL_CHAPTERS + 1) * 100}vh`, position: 'relative' }}
    >
      {/* Sticky viewport wrapper */}
      <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden' }}>

        {/* ── Background environment (rotates fully with mouse) */}
        <div
          ref={envRef}
          style={{
            position: 'absolute', inset: '-8% -8%',
            willChange: 'transform',
            transition: 'opacity 1000ms',
            opacity: loaded ? 1 : 0,
          }}
        >
          <CockpitEnvironment chapter={chapter} />
        </div>

        {/* ── Cockpit frame overlay (slower parallax = depth) */}
        <div
          ref={frameRef}
          style={{
            position: 'absolute', inset: 0,
            willChange: 'transform',
            pointerEvents: 'none',
          }}
        >
          <CockpitFrame />
        </div>

        {/* ── Story text — center of viewport */}
        <div
          style={{
            position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            zIndex: 20, pointerEvents: 'none',
          }}
        >
          {CHAPTERS.map((ch, i) => (
            <ChapterText
              key={i}
              ch={ch}
              visible={chapter === i && loaded}
              onCTA={() => navigate('/register')}
            />
          ))}
        </div>

        {/* ── Scroll indicator (only on first chapter) */}
        {chapter === 0 && loaded && (
          <div
            style={{
              position: 'absolute', bottom: 40, left: '50%', transform: 'translateX(-50%)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
              zIndex: 30, animation: 'cockpit-fade-in 800ms 400ms both',
            }}
          >
            <p style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.5625rem', letterSpacing: '0.22em',
              textTransform: 'uppercase', color: 'rgba(201,214,227,0.4)',
            }}>Scroll Down</p>
            <ScrollArrow />
          </div>
        )}

        {/* ── Chapter dots (right edge) */}
        <ChapterDots total={TOTAL_CHAPTERS} active={chapter} />

        {/* ── Scan line overlay */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none',
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(14,34,56,0.03) 2px, rgba(14,34,56,0.03) 4px)',
        }} />
      </div>

      <style>{`
        @keyframes cockpit-fade-in {
          from { opacity: 0; transform: translateX(-50%) translateY(10px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @keyframes cockpit-text-in {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes cockpit-text-out {
          from { opacity: 1; transform: translateY(0); }
          to   { opacity: 0; transform: translateY(-16px); }
        }
      `}</style>
    </div>
  )
}

// ─── Chapter text block ──────────────────────────────────────────────────────
function ChapterText({
  ch, visible, onCTA,
}: {
  ch: typeof CHAPTERS[0]
  visible: boolean
  onCTA: () => void
}) {
  return (
    <div
      style={{
        position: 'absolute',
        textAlign: 'center',
        maxWidth: '640px',
        padding: '0 2rem',
        opacity:    visible ? 1 : 0,
        transform:  visible ? 'translateY(0)' : 'translateY(18px)',
        transition: visible
          ? 'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)'
          : 'opacity 300ms, transform 300ms',
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      {/* Tag */}
      <p style={{
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '0.5625rem', letterSpacing: '0.25em',
        textTransform: 'uppercase', color: '#A67C3D',
        marginBottom: '1rem',
      }}>
        {ch.tag}
      </p>

      {/* Heading */}
      <h2 style={{
        fontFamily: "'Space Grotesk', system-ui, sans-serif",
        fontWeight: 800,
        fontSize: 'clamp(1.75rem, 4vw, 3rem)',
        lineHeight: 1.05,
        letterSpacing: '-0.025em',
        textTransform: 'uppercase',
        color: '#F4F2EC',
        marginBottom: '1rem',
        textShadow: '0 2px 40px rgba(14,34,56,0.9)',
      }}>
        {ch.heading}
      </h2>

      {/* Body */}
      <p style={{
        fontFamily: "'Inter', system-ui, sans-serif",
        fontSize: 'clamp(0.875rem, 1.5vw, 1rem)',
        lineHeight: 1.65,
        color: 'rgba(201,214,227,0.7)',
        maxWidth: '480px',
        margin: '0 auto',
        textShadow: '0 1px 20px rgba(14,34,56,0.8)',
      }}>
        {ch.body}
      </p>

      {/* CTA (last chapter only) */}
      {ch.cta && (
        <button
          onClick={onCTA}
          style={{
            marginTop: '2rem',
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.75rem 2rem',
            background: '#A67C3D',
            border: 'none',
            color: '#0E2238',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.75rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'filter 200ms',
            pointerEvents: 'auto',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.filter = 'brightness(1.15)' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.filter = 'brightness(1)' }}
        >
          {ch.cta}
        </button>
      )}
    </div>
  )
}

// ─── Chapter progress dots (right edge) ─────────────────────────────────────
function ChapterDots({ total, active }: { total: number; active: number }) {
  return (
    <div style={{
      position: 'absolute', right: 28, top: '50%', transform: 'translateY(-50%)',
      display: 'flex', flexDirection: 'column', gap: 10, zIndex: 30,
    }}>
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          style={{
            width:  i === active ? 2 : 2,
            height: i === active ? 20 : 6,
            background: i === active ? '#A67C3D' : 'rgba(201,214,227,0.2)',
            borderRadius: 1,
            transition: 'all 400ms cubic-bezier(0.16,1,0.3,1)',
          }}
        />
      ))}
    </div>
  )
}

// ─── Cockpit frame (SVG edges that feel like you're inside a machine) ────────
function CockpitFrame() {
  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      aria-hidden="true"
    >
      {/* Dark vignette corners */}
      <defs>
        <radialGradient id="vignette" cx="50%" cy="50%" r="70%">
          <stop offset="30%" stopColor="transparent" />
          <stop offset="100%" stopColor="rgba(8,18,32,0.85)" />
        </radialGradient>
        <radialGradient id="inner-glow" cx="50%" cy="50%" r="40%">
          <stop offset="0%"  stopColor="rgba(166,124,61,0.05)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        {/* Brass line gradient */}
        <linearGradient id="brass-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%"   stopColor="transparent" />
          <stop offset="30%"  stopColor="rgba(166,124,61,0.6)" />
          <stop offset="70%"  stopColor="rgba(166,124,61,0.6)" />
          <stop offset="100%" stopColor="transparent" />
        </linearGradient>
        <linearGradient id="brass-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="transparent" />
          <stop offset="30%"  stopColor="rgba(166,124,61,0.4)" />
          <stop offset="70%"  stopColor="rgba(166,124,61,0.4)" />
          <stop offset="100%" stopColor="transparent" />
        </linearGradient>
      </defs>

      {/* Vignette */}
      <rect width="1440" height="900" fill="url(#vignette)" />
      {/* Inner glow */}
      <rect width="1440" height="900" fill="url(#inner-glow)" />

      {/* ── Left panel (cockpit strut) */}
      <g opacity="0.85">
        {/* Left vertical strut */}
        <polygon points="0,0 160,0 220,900 0,900" fill="rgba(8,18,30,0.75)" />
        {/* Strut inner edge (brass) */}
        <line x1="155" y1="0" x2="215" y2="900" stroke="url(#brass-v)" strokeWidth="1" />
        {/* Left panel accent lines */}
        <line x1="60"  y1="80"  x2="140" y2="80"  stroke="rgba(166,124,61,0.3)" strokeWidth="0.75" />
        <line x1="60"  y1="820" x2="140" y2="820" stroke="rgba(166,124,61,0.3)" strokeWidth="0.75" />
        {/* Left panel vertical accent */}
        <line x1="80" y1="100" x2="80" y2="800" stroke="rgba(201,214,227,0.06)" strokeWidth="0.5" />
        {/* Left glowing bar */}
        <rect x="88" y="200" width="4" height="280" rx="2"
          fill="none" stroke="rgba(76,184,196,0.5)" strokeWidth="1"
        />
        <rect x="88" y="200" width="4" height="280" rx="2"
          fill="rgba(76,184,196,0.08)"
        />
        {/* Corner bracket TL */}
        <polyline points="30,30 30,80 80,80" fill="none" stroke="rgba(166,124,61,0.45)" strokeWidth="1" />
        {/* Corner bracket BL */}
        <polyline points="30,870 30,820 80,820" fill="none" stroke="rgba(166,124,61,0.45)" strokeWidth="1" />
      </g>

      {/* ── Right panel (cockpit strut) */}
      <g opacity="0.85">
        <polygon points="1440,0 1280,0 1220,900 1440,900" fill="rgba(8,18,30,0.75)" />
        <line x1="1285" y1="0" x2="1225" y2="900" stroke="url(#brass-v)" strokeWidth="1" />
        <line x1="1300" y1="80"  x2="1380" y2="80"  stroke="rgba(166,124,61,0.3)" strokeWidth="0.75" />
        <line x1="1300" y1="820" x2="1380" y2="820" stroke="rgba(166,124,61,0.3)" strokeWidth="0.75" />
        <line x1="1360" y1="100" x2="1360" y2="800" stroke="rgba(201,214,227,0.06)" strokeWidth="0.5" />
        <rect x="1348" y="200" width="4" height="280" rx="2"
          fill="none" stroke="rgba(76,184,196,0.5)" strokeWidth="1"
        />
        <rect x="1348" y="200" width="4" height="280" rx="2"
          fill="rgba(76,184,196,0.08)"
        />
        <polyline points="1410,30 1410,80 1360,80" fill="none" stroke="rgba(166,124,61,0.45)" strokeWidth="1" />
        <polyline points="1410,870 1410,820 1360,820" fill="none" stroke="rgba(166,124,61,0.45)" strokeWidth="1" />
      </g>

      {/* ── Top bar */}
      <g>
        <rect x="0" y="0" width="1440" height="56" fill="rgba(8,18,30,0.65)" />
        {/* Top horizontal brass rule */}
        <line x1="0" y1="56" x2="1440" y2="56" stroke="url(#brass-h)" strokeWidth="1" />
        {/* Top centre notch */}
        <polygon points="660,0 780,0 740,56 700,56" fill="rgba(166,124,61,0.08)" />
        <line x1="700" y1="56" x2="660" y2="0" stroke="rgba(166,124,61,0.3)" strokeWidth="0.75" />
        <line x1="740" y1="56" x2="780" y2="0" stroke="rgba(166,124,61,0.3)" strokeWidth="0.75" />
        {/* Status dots top-left */}
        <circle cx="240" cy="28" r="3" fill="rgba(110,139,92,0.7)" />
        <circle cx="258" cy="28" r="3" fill="rgba(166,124,61,0.5)" />
        <circle cx="276" cy="28" r="3" fill="rgba(76,184,196,0.4)" />
        {/* Top-right label */}
        <text x="1200" y="33" fontFamily="'JetBrains Mono', monospace" fontSize="8"
          fill="rgba(201,214,227,0.25)" letterSpacing="2">SYS:ONLINE</text>
      </g>

      {/* ── Bottom HUD bar */}
      <g>
        <rect x="160" y="844" width="1120" height="56" fill="rgba(8,18,30,0.7)" />
        <line x1="160" y1="844" x2="1280" y2="844" stroke="url(#brass-h)" strokeWidth="1" />
        {/* Centre console panel */}
        <rect x="560" y="848" width="320" height="44" rx="0" fill="rgba(14,34,56,0.8)" stroke="rgba(166,124,61,0.2)" strokeWidth="0.75" />
        {/* Mini nodes inside console */}
        {[620,680,720,760,820].map((x, i) => (
          <g key={i}>
            <circle cx={x} cy="870" r="4" fill="rgba(14,34,56,0.95)" stroke="rgba(201,214,227,0.3)" strokeWidth="0.75" />
            {i > 0 && <line x1={[620,680,720,760][i-1]} y1="870" x2={x} y2="870" stroke="rgba(166,124,61,0.3)" strokeWidth="0.5" strokeDasharray="2 2" />}
          </g>
        ))}
        {/* Bottom-left coords */}
        <text x="180" y="875" fontFamily="'JetBrains Mono', monospace" fontSize="7"
          fill="rgba(201,214,227,0.2)" letterSpacing="1">LAT:28.6 LON:77.2</text>
        {/* Bottom-right */}
        <text x="1050" y="875" fontFamily="'JetBrains Mono', monospace" fontSize="7"
          fill="rgba(201,214,227,0.2)" letterSpacing="1">SCHEMATIC v1.0</text>
      </g>

      {/* ── Centre aperture / window frame */}
      <rect
        x="220" y="60" width="1000" height="780"
        fill="none"
        stroke="rgba(201,214,227,0.04)"
        strokeWidth="1"
      />
      {/* Thin brass inner frame */}
      <rect
        x="230" y="68" width="980" height="764"
        fill="none"
        stroke="rgba(166,124,61,0.08)"
        strokeWidth="0.75"
      />

      {/* ── Crosshair reticle (centre) */}
      <g opacity="0.25">
        <line x1="700" y1="430" x2="740" y2="430" stroke="#A67C3D" strokeWidth="0.75" />
        <line x1="720" y1="410" x2="720" y2="450" stroke="#A67C3D" strokeWidth="0.75" />
        <circle cx="720" cy="430" r="12" fill="none" stroke="#A67C3D" strokeWidth="0.5" />
      </g>
    </svg>
  )
}

// ─── Background environment (changes subtly per chapter) ─────────────────────
function CockpitEnvironment({ chapter }: { chapter: number }) {
  // Blueprint-toned depth layers
  const bgColors = [
    'radial-gradient(ellipse 120% 80% at 50% 60%, #0d1f35 0%, #060e18 100%)',  // ch0 deep dark
    'radial-gradient(ellipse 120% 80% at 50% 60%, #0a1828 0%, #060e18 100%)',  // ch1 slightly darker
    'radial-gradient(ellipse 140% 90% at 50% 55%, #0e2238 0%, #060e18 100%)',  // ch2 blueprint
    'radial-gradient(ellipse 140% 90% at 50% 55%, #0f2540 0%, #060e18 100%)',  // ch3 warmer
  ]

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>

      {/* Sky / depth gradient */}
      <div style={{
        position: 'absolute', inset: 0,
        background: bgColors[chapter] ?? bgColors[0],
        transition: 'background 1200ms cubic-bezier(0.16,1,0.3,1)',
      }} />

      {/* Star field */}
      <StarField />

      {/* Horizon city silhouette */}
      <CityLine chapter={chapter} />

      {/* Node graph floating in midground */}
      <FloatingNodes chapter={chapter} />

      {/* Depth fog at bottom */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: '35%',
        background: 'linear-gradient(to top, rgba(6,14,24,0.9) 0%, transparent 100%)',
        pointerEvents: 'none',
      }} />
    </div>
  )
}

// ─── Star field ───────────────────────────────────────────────────────────────
const STARS = Array.from({ length: 120 }, (_, i) => ({
  x: (i * 137.508 % 100),
  y: (i * 97.3   % 55),
  r: 0.5 + (i % 3) * 0.4,
  o: 0.2 + (i % 4) * 0.15,
}))

function StarField() {
  return (
    <svg
      style={{ position: 'absolute', inset: 0, width: '100%', height: '60%' }}
      viewBox="0 0 100 55"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="white" opacity={s.o} />
      ))}
    </svg>
  )
}

// ─── City silhouette ─────────────────────────────────────────────────────────
function CityLine({ chapter }: { chapter: number }) {
  const chapterColors = ['#A67C3D22', '#A67C3D18', '#4CB8C430', '#A67C3D35']

  // Building data: [x, width, height]
  const buildings: [number, number, number][] = [
    [0,60,120],[60,40,180],[100,80,140],[180,50,200],[230,70,160],
    [300,55,220],[355,45,170],[400,90,240],[490,60,190],[550,80,150],
    [630,50,210],[680,70,180],[750,55,230],[805,85,160],[890,60,200],
    [950,75,140],[1025,55,190],[1080,90,160],[1170,60,220],[1230,50,170],
    [1280,80,140],[1360,60,190],[1420,80,120],
  ]

  const w = 1440, horizonY = 560

  return (
    <svg
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      viewBox={`0 0 ${w} 900`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bld-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a3a5c" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#0a1828" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* Ground plane */}
      <rect x="0" y={horizonY} width={w} height={900 - horizonY} fill="rgba(6,14,24,0.95)" />

      {/* Buildings */}
      {buildings.map(([bx, bw, bh], i) => (
        <g key={i}>
          <rect
            x={bx} y={horizonY - bh} width={bw} height={bh}
            fill="url(#bld-grad)"
          />
          {/* Lit windows */}
          {Array.from({ length: Math.floor(bh / 22) }).map((_, row) =>
            Array.from({ length: Math.floor(bw / 14) }).map((_, col) => {
              const lit = (i * 7 + row * 3 + col * 5) % 9 > 4
              return lit ? (
                <rect
                  key={`${row}-${col}`}
                  x={bx + col * 14 + 4}
                  y={horizonY - bh + row * 22 + 8}
                  width={6} height={10}
                  fill={chapterColors[chapter] ?? chapterColors[0]}
                  opacity={0.6 + (col % 3) * 0.15}
                />
              ) : null
            })
          )}
        </g>
      ))}

      {/* Horizon glow */}
      <ellipse
        cx={w / 2} cy={horizonY} rx={600} ry={60}
        fill="rgba(166,124,61,0.06)"
      />
    </svg>
  )
}

// ─── Floating 3D-ish node graph in midground ──────────────────────────────────
const GRAPH_NODES: [number, number][] = [
  [720, 320], [600, 380], [840, 380], [560, 460], [700, 460], [740, 460], [880, 460],
]
const GRAPH_EDGES: [number, number][] = [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]]

function FloatingNodes({ chapter }: { chapter: number }) {
  // Nodes appear progressively per chapter
  const visibleCount = [2, 4, 6, 7][chapter] ?? 7

  return (
    <svg
      style={{
        position: 'absolute',
        top: '15%', left: 0, width: '100%', height: '60%',
        opacity: 0.28,
        transition: 'opacity 800ms',
      }}
      viewBox="0 0 1440 540"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {GRAPH_EDGES.map(([a, b], i) => {
        if (a >= visibleCount || b >= visibleCount) return null
        return (
          <line
            key={i}
            x1={GRAPH_NODES[a][0]} y1={GRAPH_NODES[a][1]}
            x2={GRAPH_NODES[b][0]} y2={GRAPH_NODES[b][1]}
            stroke="#A67C3D" strokeWidth="0.75" strokeDasharray="4 3"
          />
        )
      })}
      {GRAPH_NODES.slice(0, visibleCount).map(([nx, ny], i) => (
        <g key={i}
          style={{
            opacity:    1,
            transition: `opacity 600ms ${i * 100}ms`,
          }}
        >
          <circle cx={nx} cy={ny} r={10} fill="rgba(14,34,56,0.95)" stroke="#C9D6E3" strokeWidth="0.75" />
          {i === 0 && <circle cx={nx} cy={ny} r={4} fill="#A67C3D" />}
        </g>
      ))}
    </svg>
  )
}

// ─── Scroll arrow ─────────────────────────────────────────────────────────────
function ScrollArrow() {
  return (
    <svg width="16" height="24" viewBox="0 0 16 24" fill="none"
      style={{ animation: 'bounce 1.6s ease-in-out infinite' }}
    >
      <line x1="8" y1="0" x2="8" y2="16" stroke="rgba(201,214,227,0.3)" strokeWidth="1" />
      <polyline points="4,13 8,18 12,13" fill="none" stroke="rgba(201,214,227,0.3)" strokeWidth="1" />
      <style>{`@keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(4px)} }`}</style>
    </svg>
  )
}
