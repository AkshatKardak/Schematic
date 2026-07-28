// CockpitHero v3 — Sazabi-style cockpit with:
//   1. Fly-forward zoom as user scrolls (perspective scale)
//   2. Clickable floating nodes that pop tooltip cards with connector lines
//   3. Story chapters inside the cockpit per scroll
//   4. Mouse/gyro parallax head-turn
import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

// ─── Story chapters ────────────────────────────────────────────────────────────
const CHAPTERS = [
  {
    tag:     '001 — THE PROBLEM',
    heading: 'You built\nsomething real.',
    body:    'Your product is a pipeline. Data flows, systems talk, decisions cascade. But when you try to explain it — every format breaks.',
    cta:     null,
  },
  {
    tag:     '002 — THE TOOLS',
    heading: 'Slides fail.\nDiagrams fail.',
    body:    'Forty-box architecture diagrams that go nowhere. Loom recordings no one watches. Your complexity deserves better than static.',
    cta:     null,
  },
  {
    tag:     '003 — THE INSIGHT',
    heading: 'Systems\nhave rhythm.',
    body:    'When you walk someone through your product in person — you gesture, sequence, reveal one layer at a time. Schematic puts that rhythm online.',
    cta:     null,
  },
  {
    tag:     '004 — THE METHOD',
    heading: 'Describe.\nGenerate. Publish.',
    body:    'Write in plain language. Pick a topology. Schematic builds a scroll-driven visual explainer — share a link, no code needed.',
    cta:     'Start Building →',
  },
]

// ─── Clickable node definitions (appear over city) ────────────────────────────
// Each node lives at a % position in the viewport and triggers a tooltip card
const NODES: {
  id:    string
  cx:    number   // % from left
  cy:    number   // % from top
  color: string
  title: string
  body:  string
  dir:   'left' | 'right'
}[] = [
  {
    id:    'input',
    cx:    28, cy: 52,
    color: '#A67C3D',
    title: 'Plain-Language Input',
    body:  'Describe your product in one paragraph. Schematic parses intent, entities, and relationships — no diagram tools, no drag-and-drop.',
    dir:   'left',
  },
  {
    id:    'topology',
    cx:    55, cy: 44,
    color: '#4CB8C4',
    title: 'Topology Engine',
    body:  'Automatically selects the right graph shape — linear pipeline, hub-and-spoke, mesh, or tree — based on your description.',
    dir:   'right',
  },
  {
    id:    'publish',
    cx:    74, cy: 57,
    color: '#6E8B5C',
    title: 'One-Link Publish',
    body:  'Every explainer gets a public URL. Embed it in your docs, pitch deck, or product page. Viewers scroll through it — no login required.',
    dir:   'right',
  },
]

export default function CockpitHero({ loaded }: { loaded: boolean }) {
  const navigate    = useNavigate()
  const sectionRef  = useRef<HTMLDivElement>(null)
  const envRef      = useRef<HTMLDivElement>(null)
  const frameRef    = useRef<HTMLDivElement>(null)
  const mouse       = useRef({ x: 0, y: 0 })
  const smoothed    = useRef({ x: 0, y: 0 })
  const rafRef      = useRef<number>(0)

  const [chapter,     setChapter]     = useState(0)
  const [scrollPct,   setScrollPct]   = useState(0)   // 0..1 across full section
  const [activeNode,  setActiveNode]  = useState<string | null>(null)

  // ─── Parallax + zoom RAF loop ─────────────────────────────────────────────
  const tick = useCallback(() => {
    smoothed.current.x += (mouse.current.x - smoothed.current.x) * 0.055
    smoothed.current.y += (mouse.current.y - smoothed.current.y) * 0.055
    const sx = smoothed.current.x
    const sy = smoothed.current.y

    if (envRef.current) {
      // Zoom forward as scroll increases (1.04 → 1.35)
      const zoom = 1.04 + scrollPct * 0.31
      envRef.current.style.transform =
        `perspective(900px)
         rotateY(${sx * 10}deg)
         rotateX(${sy * -6}deg)
         scale(${zoom})`
    }
    if (frameRef.current) {
      frameRef.current.style.transform =
        `perspective(1200px)
         rotateY(${sx * 5}deg)
         rotateX(${sy * -3}deg)`
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [scrollPct])

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [tick])

  // ─── Mouse listener ───────────────────────────────────────────────────────
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouse.current.x =  (e.clientX / window.innerWidth  - 0.5) * 2
      mouse.current.y = -(e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  // ─── Gyroscope ────────────────────────────────────────────────────────────
  useEffect(() => {
    let granted = false
    const handle = (e: DeviceOrientationEvent) => {
      mouse.current.x =  Math.max(-1, Math.min(1, (e.gamma ?? 0) / 28))
      mouse.current.y = -Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 28))
    }
    const request = async () => {
      const DO = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
      if (typeof DO.requestPermission === 'function') {
        try { const r = await DO.requestPermission(); if (r === 'granted') { granted = true; window.addEventListener('deviceorientation', handle, { passive: true }) } } catch (_) {}
      } else { granted = true; window.addEventListener('deviceorientation', handle, { passive: true }) }
    }
    const onTouch = () => { if (!granted) request(); window.removeEventListener('touchstart', onTouch) }
    window.addEventListener('touchstart', onTouch, { passive: true })
    return () => { window.removeEventListener('touchstart', onTouch); window.removeEventListener('deviceorientation', handle) }
  }, [])

  // ─── Scroll → chapter + scrollPct ────────────────────────────────────────
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const onScroll = () => {
      const rect    = el.getBoundingClientRect()
      const total   = el.offsetHeight - window.innerHeight
      const scrolled = Math.max(0, -rect.top)
      const pct      = Math.min(1, scrolled / total)
      setScrollPct(pct)
      setChapter(Math.min(CHAPTERS.length - 1, Math.floor(pct * CHAPTERS.length)))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Dismiss node tooltip on scroll or outside click
  useEffect(() => {
    const dismiss = () => setActiveNode(null)
    window.addEventListener('scroll', dismiss, { passive: true })
    return () => window.removeEventListener('scroll', dismiss)
  }, [])

  return (
    <div ref={sectionRef} style={{ height: `${(CHAPTERS.length + 1) * 100}vh`, position: 'relative' }}>
      <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden' }}>

        {/* ── Environment (zooms forward + parallax) ── */}
        <div
          ref={envRef}
          style={{
            position: 'absolute', inset: '-10% -10%',
            willChange: 'transform',
            opacity: loaded ? 1 : 0,
            transition: 'opacity 1000ms',
          }}
        >
          <CockpitEnvironment chapter={chapter} />

          {/* Floating clickable nodes */}
          {NODES.map(node => (
            <NodePin
              key={node.id}
              node={node}
              active={activeNode === node.id}
              show={chapter >= 1 && loaded}
              onClick={() => setActiveNode(activeNode === node.id ? null : node.id)}
            />
          ))}
        </div>

        {/* ── Cockpit frame (slower parallax) ── */}
        <div ref={frameRef} style={{ position: 'absolute', inset: 0, willChange: 'transform', pointerEvents: 'none' }}>
          <CockpitFrame />
        </div>

        {/* ── Story text (centre) ── */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 20, pointerEvents: 'none' }}>
          {CHAPTERS.map((ch, i) => (
            <ChapterText key={i} ch={ch} visible={chapter === i && loaded} onCTA={() => navigate('/register')} />
          ))}
        </div>

        {/* ── Scroll indicator ── */}
        {chapter === 0 && loaded && (
          <div style={{ position: 'absolute', bottom: 40, left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 30, animation: 'ck-fadein 700ms 400ms both' }}>
            <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.5625rem', letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(201,214,227,0.4)' }}>Scroll Down</p>
            <ScrollArrow />
          </div>
        )}

        {/* ── Chapter dots ── */}
        <ChapterDots total={CHAPTERS.length} active={chapter} />

        {/* ── CRT scanlines ── */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none', backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(14,34,56,0.03) 2px, rgba(14,34,56,0.03) 4px)' }} />
      </div>

      <style>{`
        @keyframes ck-fadein  { from { opacity:0; transform:translateX(-50%) translateY(10px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        @keyframes ck-tooltip { from { opacity:0; transform:translateY(6px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes ck-pulse   { 0%,100% { r: 7; opacity: 0.8; } 50% { r: 10; opacity: 0.4; } }
      `}</style>
    </div>
  )
}

// ─── NodePin — clickable node with tooltip card ──────────────────────────────
function NodePin({
  node, active, show, onClick,
}: {
  node: typeof NODES[0]
  active: boolean
  show: boolean
  onClick: () => void
}) {
  const lineLen  = 120
  const cardW    = 260
  const isLeft   = node.dir === 'left'

  return (
    <div
      style={{
        position: 'absolute',
        left:    `${node.cx}%`,
        top:     `${node.cy}%`,
        transform: 'translate(-50%, -50%)',
        zIndex: 15,
        opacity:    show ? 1 : 0,
        transition: `opacity 600ms ${NODES.findIndex(n => n.id === node.id) * 150}ms`,
      }}
    >
      {/* Pulse ring + dot */}
      <div
        onClick={onClick}
        style={{ position: 'relative', width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        {/* Outer pulse ring */}
        <div style={{
          position: 'absolute', inset: -6,
          borderRadius: '50%',
          border: `1px solid ${node.color}`,
          opacity: active ? 0.9 : 0.35,
          animation: 'ck-pulse-ring 2s ease-in-out infinite',
          transition: 'opacity 300ms',
        }} />
        {/* Core dot */}
        <div style={{
          width: 12, height: 12, borderRadius: '50%',
          background: node.color,
          boxShadow: `0 0 12px ${node.color}`,
          transition: 'transform 200ms',
          transform: active ? 'scale(1.3)' : 'scale(1)',
        }} />
      </div>

      {/* Connector + card */}
      {active && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            [isLeft ? 'right' : 'left']: '100%',
            transform: 'translateY(-50%)',
            display: 'flex',
            flexDirection: isLeft ? 'row-reverse' : 'row',
            alignItems: 'center',
            gap: 0,
            animation: 'ck-tooltip 350ms cubic-bezier(0.16,1,0.3,1) both',
            zIndex: 40,
          }}
        >
          {/* Connector line */}
          <div style={{
            width: lineLen,
            height: 1,
            background: `linear-gradient(${isLeft ? '270deg' : '90deg'}, ${node.color}, transparent)`,
            flexShrink: 0,
          }} />

          {/* Card */}
          <div style={{
            width: cardW,
            background: 'rgba(10,22,38,0.92)',
            border: `1px solid ${node.color}40`,
            backdropFilter: 'blur(12px)',
            padding: '14px 16px',
            flexShrink: 0,
          }}>
            {/* Card header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: 4, background: `${node.color}22`, border: `1px solid ${node.color}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <NodeIcon color={node.color} />
              </div>
              <p style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif", fontWeight: 700, fontSize: '0.8125rem', color: '#F4F2EC', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
                {node.title}
              </p>
            </div>
            <p style={{ fontFamily: "'Inter', system-ui, sans-serif", fontSize: '0.75rem', lineHeight: 1.6, color: 'rgba(201,214,227,0.65)' }}>
              {node.body}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function NodeIcon({ color }: { color: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="7" r="5" stroke={color} strokeWidth="1" />
      <circle cx="7" cy="7" r="2" fill={color} />
    </svg>
  )
}

// ─── Chapter text ──────────────────────────────────────────────────────────────
function ChapterText({ ch, visible, onCTA }: { ch: typeof CHAPTERS[0]; visible: boolean; onCTA: () => void }) {
  return (
    <div style={{
      position: 'absolute',
      textAlign: 'center',
      maxWidth: '600px',
      padding: '0 2rem',
      opacity:    visible ? 1 : 0,
      transform:  visible ? 'translateY(0)' : 'translateY(18px)',
      transition: visible
        ? 'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)'
        : 'opacity 250ms, transform 250ms',
      pointerEvents: visible ? 'auto' : 'none',
    }}>
      <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.5625rem', letterSpacing: '0.25em', textTransform: 'uppercase', color: '#A67C3D', marginBottom: '1rem' }}>
        {ch.tag}
      </p>
      <h2 style={{
        fontFamily: "'Space Grotesk', system-ui, sans-serif",
        fontWeight: 800,
        fontSize: 'clamp(2rem, 5vw, 3.5rem)',
        lineHeight: 1.05,
        letterSpacing: '-0.03em',
        textTransform: 'uppercase',
        color: '#F4F2EC',
        marginBottom: '1rem',
        textShadow: '0 2px 40px rgba(6,14,24,0.95)',
        whiteSpace: 'pre-line',
      }}>{ch.heading}</h2>
      <p style={{ fontFamily: "'Inter', system-ui, sans-serif", fontSize: 'clamp(0.875rem, 1.4vw, 1rem)', lineHeight: 1.7, color: 'rgba(201,214,227,0.65)', maxWidth: '440px', margin: '0 auto', textShadow: '0 1px 20px rgba(6,14,24,0.9)' }}>
        {ch.body}
      </p>
      {ch.cta && (
        <button
          onClick={onCTA}
          style={{ marginTop: '2rem', padding: '0.75rem 2.25rem', background: '#A67C3D', border: 'none', color: '#0E2238', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer', transition: 'filter 200ms', pointerEvents: 'auto' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.filter = 'brightness(1.15)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.filter = 'brightness(1)' }}
        >{ch.cta}</button>
      )}
    </div>
  )
}

// ─── Chapter dots ─────────────────────────────────────────────────────────────
function ChapterDots({ total, active }: { total: number; active: number }) {
  return (
    <div style={{ position: 'absolute', right: 28, top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: 10, zIndex: 30 }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{ width: 2, height: i === active ? 20 : 6, background: i === active ? '#A67C3D' : 'rgba(201,214,227,0.2)', borderRadius: 1, transition: 'all 400ms cubic-bezier(0.16,1,0.3,1)' }} />
      ))}
    </div>
  )
}

// ─── CockpitFrame SVG ─────────────────────────────────────────────────────────
function CockpitFrame() {
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
      <defs>
        <radialGradient id="ck-vignette" cx="50%" cy="50%" r="70%">
          <stop offset="30%" stopColor="transparent" />
          <stop offset="100%" stopColor="rgba(6,14,24,0.9)" />
        </radialGradient>
        <linearGradient id="ck-brass-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%"   stopColor="transparent" />
          <stop offset="25%"  stopColor="rgba(166,124,61,0.55)" />
          <stop offset="75%"  stopColor="rgba(166,124,61,0.55)" />
          <stop offset="100%" stopColor="transparent" />
        </linearGradient>
        <linearGradient id="ck-brass-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="transparent" />
          <stop offset="30%"  stopColor="rgba(166,124,61,0.4)" />
          <stop offset="70%"  stopColor="rgba(166,124,61,0.4)" />
          <stop offset="100%" stopColor="transparent" />
        </linearGradient>
      </defs>

      {/* Vignette */}
      <rect width="1440" height="900" fill="url(#ck-vignette)" />

      {/* Left strut */}
      <polygon points="0,0 175,0 235,900 0,900" fill="rgba(6,14,24,0.8)" />
      <line x1="170" y1="0" x2="230" y2="900" stroke="url(#ck-brass-v)" strokeWidth="1" />
      <rect x="85" y="180" width="3" height="320" rx="1.5" fill="none" stroke="rgba(76,184,196,0.55)" strokeWidth="1" />
      <rect x="85" y="180" width="3" height="320" rx="1.5" fill="rgba(76,184,196,0.07)" />
      <polyline points="28,28 28,72 72,72" fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1" />
      <polyline points="28,872 28,828 72,828" fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1" />
      <line x1="50" y1="90" x2="150" y2="90" stroke="rgba(166,124,61,0.25)" strokeWidth="0.75" />
      <line x1="50" y1="810" x2="150" y2="810" stroke="rgba(166,124,61,0.25)" strokeWidth="0.75" />

      {/* Right strut */}
      <polygon points="1440,0 1265,0 1205,900 1440,900" fill="rgba(6,14,24,0.8)" />
      <line x1="1270" y1="0" x2="1210" y2="900" stroke="url(#ck-brass-v)" strokeWidth="1" />
      <rect x="1352" y="180" width="3" height="320" rx="1.5" fill="none" stroke="rgba(76,184,196,0.55)" strokeWidth="1" />
      <rect x="1352" y="180" width="3" height="320" rx="1.5" fill="rgba(76,184,196,0.07)" />
      <polyline points="1412,28 1412,72 1368,72" fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1" />
      <polyline points="1412,872 1412,828 1368,828" fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1" />
      <line x1="1290" y1="90" x2="1390" y2="90" stroke="rgba(166,124,61,0.25)" strokeWidth="0.75" />
      <line x1="1290" y1="810" x2="1390" y2="810" stroke="rgba(166,124,61,0.25)" strokeWidth="0.75" />

      {/* Top HUD */}
      <rect x="0" y="0" width="1440" height="52" fill="rgba(6,14,24,0.7)" />
      <line x1="0" y1="52" x2="1440" y2="52" stroke="url(#ck-brass-h)" strokeWidth="1" />
      <polygon points="665,0 775,0 748,52 692,52" fill="rgba(166,124,61,0.07)" />
      <line x1="692" y1="52" x2="665" y2="0" stroke="rgba(166,124,61,0.28)" strokeWidth="0.75" />
      <line x1="748" y1="52" x2="775" y2="0" stroke="rgba(166,124,61,0.28)" strokeWidth="0.75" />
      <circle cx="250" cy="26" r="3" fill="rgba(110,139,92,0.8)" />
      <circle cx="268" cy="26" r="3" fill="rgba(166,124,61,0.6)" />
      <circle cx="286" cy="26" r="3" fill="rgba(76,184,196,0.45)" />
      <text x="1160" y="31" fontFamily="'JetBrains Mono',monospace" fontSize="7.5" fill="rgba(201,214,227,0.22)" letterSpacing="2">SYS:ONLINE</text>
      <text x="720" y="30" textAnchor="middle" fontFamily="'Space Grotesk',sans-serif" fontSize="9" fontWeight="700" fill="rgba(201,214,227,0.18)" letterSpacing="4">SCHEMATIC</text>

      {/* Bottom HUD */}
      <rect x="175" y="848" width="1090" height="52" fill="rgba(6,14,24,0.75)" />
      <line x1="175" y1="848" x2="1265" y2="848" stroke="url(#ck-brass-h)" strokeWidth="1" />
      <rect x="560" y="852" width="320" height="40" fill="rgba(10,22,38,0.85)" stroke="rgba(166,124,61,0.18)" strokeWidth="0.75" />
      {[624,672,720,768,816].map((x, i) => (
        <g key={i}>
          <circle cx={x} cy="872" r="4" fill="rgba(10,22,38,0.95)" stroke="rgba(201,214,227,0.28)" strokeWidth="0.75" />
          {i > 0 && <line x1={[624,672,720,768][i-1]} y1="872" x2={x} y2="872" stroke="rgba(166,124,61,0.28)" strokeWidth="0.5" strokeDasharray="3 2" />}
        </g>
      ))}
      <text x="196" y="872" fontFamily="'JetBrains Mono',monospace" fontSize="7" fill="rgba(201,214,227,0.18)" letterSpacing="1">INPUT → PARSE → GRAPH → PUBLISH</text>
      <text x="1060" y="872" fontFamily="'JetBrains Mono',monospace" fontSize="7" fill="rgba(201,214,227,0.18)" letterSpacing="1">v1.0.0</text>

      {/* Centre aperture */}
      <rect x="240" y="56" width="960" height="788" fill="none" stroke="rgba(201,214,227,0.035)" strokeWidth="1" />

      {/* Crosshair */}
      <g opacity="0.18">
        <line x1="695" y1="430" x2="725" y2="430" stroke="#A67C3D" strokeWidth="0.75" />
        <line x1="710" y1="415" x2="710" y2="445" stroke="#A67C3D" strokeWidth="0.75" />
        <circle cx="710" cy="430" r="10" fill="none" stroke="#A67C3D" strokeWidth="0.5" />
      </g>

      {/* Hint text — click nodes */}
      <text x="710" y="790" textAnchor="middle" fontFamily="'JetBrains Mono',monospace" fontSize="7" fill="rgba(201,214,227,0.18)" letterSpacing="2">CLICK NODES TO EXPLORE</text>
    </svg>
  )
}

// ─── Background environment ────────────────────────────────────────────────────
function CockpitEnvironment({ chapter }: { chapter: number }) {
  const bgs = [
    'radial-gradient(ellipse 130% 80% at 50% 65%, #0d2035 0%, #060e18 100%)',
    'radial-gradient(ellipse 130% 80% at 50% 65%, #0a1c30 0%, #060e18 100%)',
    'radial-gradient(ellipse 140% 85% at 50% 60%, #0e2238 0%, #060e18 100%)',
    'radial-gradient(ellipse 140% 85% at 50% 60%, #102640 0%, #060e18 100%)',
  ]
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: bgs[chapter] ?? bgs[0], transition: 'background 1200ms cubic-bezier(0.16,1,0.3,1)' }} />
      <StarField />
      <CityLine chapter={chapter} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '35%', background: 'linear-gradient(to top, rgba(6,14,24,0.92) 0%, transparent 100%)', pointerEvents: 'none' }} />
    </div>
  )
}

// ─── Stars ────────────────────────────────────────────────────────────────────
const STARS = Array.from({ length: 130 }, (_, i) => ({ x: (i * 137.508 % 100), y: (i * 97.3 % 55), r: 0.5 + (i % 3) * 0.35, o: 0.15 + (i % 5) * 0.12 }))
function StarField() {
  return (
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '58%' }} viewBox="0 0 100 55" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="white" opacity={s.o} />)}
    </svg>
  )
}

// ─── City silhouette ──────────────────────────────────────────────────────────
const BUILDINGS: [number, number, number][] = [
  [0,55,110],[55,38,165],[93,75,130],[168,48,190],[216,65,150],
  [281,52,210],[333,42,160],[375,88,230],[463,58,180],[521,76,145],
  [597,48,200],[645,68,175],[713,52,225],[765,82,155],[847,58,195],
  [905,72,138],[977,52,185],[1029,88,155],[1117,58,215],[1175,48,165],
  [1223,76,135],[1299,58,185],[1357,82,118],
]
const WIN_COLORS = ['#A67C3D22','#A67C3D18','#4CB8C430','#A67C3D35']

function CityLine({ chapter }: { chapter: number }) {
  const W = 1440, HY = 560
  return (
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} viewBox={`0 0 ${W} 900`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="bld-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a3a5c" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0a1828" stopOpacity="0.92" />
        </linearGradient>
      </defs>
      <rect x="0" y={HY} width={W} height={900 - HY} fill="rgba(5,12,22,0.96)" />
      {BUILDINGS.map(([bx, bw, bh], i) => (
        <g key={i}>
          <rect x={bx} y={HY - bh} width={bw} height={bh} fill="url(#bld-g)" />
          {Array.from({ length: Math.floor(bh / 22) }).map((_, row) =>
            Array.from({ length: Math.floor(bw / 14) }).map((_, col) => {
              const lit = (i * 7 + row * 3 + col * 5) % 9 > 4
              return lit ? <rect key={`${row}-${col}`} x={bx + col * 14 + 4} y={HY - bh + row * 22 + 8} width={6} height={10} fill={WIN_COLORS[chapter] ?? WIN_COLORS[0]} opacity={0.55 + (col % 3) * 0.18} /> : null
            })
          )}
        </g>
      ))}
      <ellipse cx={W / 2} cy={HY} rx={550} ry={55} fill="rgba(166,124,61,0.05)" />
    </svg>
  )
}

// ─── Scroll arrow ─────────────────────────────────────────────────────────────
function ScrollArrow() {
  return (
    <svg width="16" height="24" viewBox="0 0 16 24" fill="none" style={{ animation: 'bounce 1.6s ease-in-out infinite' }}>
      <line x1="8" y1="0" x2="8" y2="16" stroke="rgba(201,214,227,0.3)" strokeWidth="1" />
      <polyline points="4,13 8,18 12,13" fill="none" stroke="rgba(201,214,227,0.3)" strokeWidth="1" />
      <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(4px)}}`}</style>
    </svg>
  )
}
