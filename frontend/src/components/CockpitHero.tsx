// CockpitHero v4 — cinematic copy, tighter scroll, depth parallax, inspect overlay
import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

// ─── Story chapters (no tag field) ───────────────────────────────────────────
const CHAPTERS = [
  {
    heading: 'A system is not a screenshot.',
    body: 'Your product has flow, dependency, and sequence. Static diagrams flatten all of that.',
    cta: null,
  },
  {
    heading: 'People need to move through it.',
    body: 'They should feel the handoff, the decision points, and the logic of the system as they scroll.',
    cta: null,
  },
  {
    heading: 'Schematic turns description into structure.',
    body: 'Write what your product does in plain language and the system maps it into a visual narrative.',
    cta: null,
  },
  {
    heading: 'Inspect the generated story.',
    body: 'Click into the system and see input, topology, flow, and publish output in one immersive sequence.',
    cta: 'Inspect Story →',
  },
]

// ─── Scroll pacing breakpoints (intentional rhythm, not even stretch) ─────────
const BREAKPOINTS = [0, 0.22, 0.5, 0.76, 1]

const getChapterFromProgress = (pct: number) => {
  for (let i = 0; i < BREAKPOINTS.length - 1; i++) {
    if (pct >= BREAKPOINTS[i] && pct < BREAKPOINTS[i + 1]) return i
  }
  return CHAPTERS.length - 1
}

// ─── Scroll range: tight pinned section ──────────────────────────────────────
const STORY_SCREENS = 3.35

// ─── Guided product story nodes ──────────────────────────────────────────────
const NODES: {
  id:    string
  cx:    number
  cy:    number
  color: string
  title: string
  body:  string
  dir:   'left' | 'right'
}[] = [
  {
    id:    'input',
    cx:    28, cy: 52,
    color: '#A67C3D',
    title: 'Describe your system',
    body:  'Plain-language input becomes structured entities. Write one paragraph and Schematic parses intent, relationships, and components — no diagram tools.',
    dir:   'left',
  },
  {
    id:    'topology',
    cx:    55, cy: 44,
    color: '#4CB8C4',
    title: 'Generate topology',
    body:  'Schematic chooses pipeline, mesh, tree, or hub layout automatically based on the structure it finds in your description.',
    dir:   'right',
  },
  {
    id:    'publish',
    cx:    74, cy: 57,
    color: '#6E8B5C',
    title: 'Publish the walkthrough',
    body:  'Viewers scroll through a hosted explainer link. No login required — embed it in docs, a pitch deck, or a product page.',
    dir:   'right',
  },
]

// ─── Inspect overlay steps ────────────────────────────────────────────────────
const INSPECT_STEPS = ['Input', 'Parse', 'Topology', 'Publish']

export default function CockpitHero({ loaded }: { loaded: boolean }) {
  const navigate    = useNavigate()
  const sectionRef  = useRef<HTMLDivElement>(null)
  const envRef      = useRef<HTMLDivElement>(null)
  const frameRef    = useRef<HTMLDivElement>(null)
  const mouse       = useRef({ x: 0, y: 0 })
  const smoothed    = useRef({ x: 0, y: 0 })
  const rafRef      = useRef<number>(0)

  const [chapter,     setChapter]     = useState(0)
  const [scrollPct,   setScrollPct]   = useState(0)
  const [activeNode,  setActiveNode]  = useState<string | null>(null)
  const [inspectOpen, setInspectOpen] = useState(false)
  const [inspectStep, setInspectStep] = useState(0)

  // ─── Parallax + zoom RAF loop — frame moves less than the world ───────────
  const tick = useCallback(() => {
    smoothed.current.x += (mouse.current.x - smoothed.current.x) * 0.055
    smoothed.current.y += (mouse.current.y - smoothed.current.y) * 0.055
    const sx = smoothed.current.x
    const sy = smoothed.current.y

    if (envRef.current) {
      const zoom = 1.02 + scrollPct * 0.22
      envRef.current.style.transform = `
        perspective(1100px)
        translate3d(${sx * -18}px, ${sy * 10}px, 0)
        rotateY(${sx * 8}deg)
        rotateX(${sy * -4.5}deg)
        scale(${zoom})
      `
    }
    if (frameRef.current) {
      frameRef.current.style.transform = `
        perspective(1400px)
        translate3d(${sx * -6}px, ${sy * 4}px, 0)
        rotateY(${sx * 3.5}deg)
        rotateX(${sy * -2}deg)
        scale(1.08)
      `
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
      const rect     = el.getBoundingClientRect()
      const total    = el.offsetHeight - window.innerHeight
      const scrolled = Math.max(0, -rect.top)
      const pct      = Math.min(1, scrolled / total)
      setScrollPct(pct)
      setChapter(getChapterFromProgress(pct))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Dismiss node tooltip on scroll
  useEffect(() => {
    const dismiss = () => setActiveNode(null)
    window.addEventListener('scroll', dismiss, { passive: true })
    return () => window.removeEventListener('scroll', dismiss)
  }, [])

  return (
    <div ref={sectionRef} style={{ height: `${STORY_SCREENS * 100}vh`, position: 'relative' }}>
      <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden' }}>

        {/* ── Environment (zooms forward + depth parallax) ── */}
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

        {/* ── Cockpit frame (slower parallax, physically closer) ── */}
        <div ref={frameRef} style={{ position: 'absolute', inset: 0, willChange: 'transform', pointerEvents: 'none' }}>
          <CockpitFrame />
        </div>

        {/* ── Story text (centre) ── */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 20, pointerEvents: 'none' }}>
          {CHAPTERS.map((ch, i) => (
            <ChapterText
              key={i}
              ch={ch}
              visible={chapter === i && loaded}
              onCTA={() => setInspectOpen(true)}
            />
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

        {/* ── Inspect overlay ── */}
        {inspectOpen && (
          <InspectOverlay
            step={inspectStep}
            onStep={setInspectStep}
            onClose={() => { setInspectOpen(false); setInspectStep(0) }}
            onRegister={() => navigate('/register')}
          />
        )}
      </div>

      <style>{`
        @keyframes ck-fadein  { from { opacity:0; transform:translateX(-50%) translateY(10px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        @keyframes ck-tooltip { from { opacity:0; transform:translateY(6px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes ck-pulse   { 0%,100% { r: 7; opacity: 0.8; } 50% { r: 10; opacity: 0.4; } }
        @keyframes ck-overlay { from { opacity:0; transform:scale(0.97); } to { opacity:1; transform:scale(1); } }
      `}</style>
    </div>
  )
}

// ─── Inspect overlay ──────────────────────────────────────────────────────────
function InspectOverlay({
  step, onStep, onClose, onRegister,
}: {
  step: number
  onStep: (s: number) => void
  onClose: () => void
  onRegister: () => void
}) {
  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
      style={{
        position: 'absolute', inset: 0, zIndex: 60,
        background: 'rgba(6,14,24,0.88)',
        backdropFilter: 'blur(18px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: 'ck-overlay 400ms cubic-bezier(0.16,1,0.3,1) both',
      }}
    >
      <div style={{ width: '100%', maxWidth: 520, padding: '2.5rem', border: '1px solid rgba(166,124,61,0.22)', background: 'rgba(10,22,38,0.95)', position: 'relative' }}>
        {/* Close */}
        <button
          onClick={onClose}
          style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: 'rgba(201,214,227,0.4)', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.65rem', letterSpacing: '0.15em', cursor: 'pointer', textTransform: 'uppercase' }}
        >ESC</button>

        {/* Step tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: '2rem' }}>
          {INSPECT_STEPS.map((s, i) => (
            <button
              key={s}
              onClick={() => onStep(i)}
              style={{
                flex: 1, padding: '0.5rem 0',
                background: step === i ? 'rgba(166,124,61,0.15)' : 'transparent',
                border: `1px solid ${step === i ? 'rgba(166,124,61,0.55)' : 'rgba(201,214,227,0.1)'}`,
                color: step === i ? '#A67C3D' : 'rgba(201,214,227,0.35)',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.5625rem', letterSpacing: '0.18em', textTransform: 'uppercase',
                cursor: 'pointer', transition: 'all 250ms',
              }}
            >{s}</button>
          ))}
        </div>

        <InspectStepContent step={step} />

        {/* Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', gap: 12 }}>
          {step > 0 ? (
            <button
              onClick={() => onStep(step - 1)}
              style={{ padding: '0.6rem 1.5rem', background: 'transparent', border: '1px solid rgba(201,214,227,0.18)', color: 'rgba(201,214,227,0.5)', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.65rem', letterSpacing: '0.14em', textTransform: 'uppercase', cursor: 'pointer' }}
            >← Back</button>
          ) : <span />}
          {step < INSPECT_STEPS.length - 1 ? (
            <button
              onClick={() => onStep(step + 1)}
              style={{ padding: '0.6rem 1.75rem', background: '#A67C3D', border: 'none', color: '#0E2238', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.65rem', letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer' }}
            >Next →</button>
          ) : (
            <button
              onClick={onRegister}
              style={{ padding: '0.6rem 1.75rem', background: '#A67C3D', border: 'none', color: '#0E2238', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.65rem', letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 700, cursor: 'pointer' }}
            >Start Building →</button>
          )}
        </div>
      </div>
    </div>
  )
}

function InspectStepContent({ step }: { step: number }) {
  const content = [
    {
      heading: 'Input',
      body: 'Describe your system in plain language. One paragraph is enough. Schematic reads it as a structured specification — no diagramming tools, no drag-and-drop grids.',
    },
    {
      heading: 'Parse',
      body: 'Entities, relationships, and decision points are extracted automatically. You see what the system understood before anything is rendered.',
    },
    {
      heading: 'Topology',
      body: 'The layout engine selects the right graph shape — linear pipeline, hub-and-spoke, mesh, or tree — based on the relationships it found.',
    },
    {
      heading: 'Publish',
      body: 'Every explainer becomes a scroll-driven walkthrough at a public URL. Embed it anywhere. Viewers move through it without logging in.',
    },
  ]
  const c = content[step]
  return (
    <div>
      <h3 style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif", fontWeight: 800, fontSize: 'clamp(1.5rem, 3vw, 2rem)', letterSpacing: '-0.02em', color: '#F4F2EC', marginBottom: '1rem' }}>{c.heading}</h3>
      <p style={{ fontFamily: "'Inter', system-ui, sans-serif", fontSize: '0.9375rem', lineHeight: 1.75, color: 'rgba(201,214,227,0.65)' }}>{c.body}</p>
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
        <div style={{
          position: 'absolute', inset: -6,
          borderRadius: '50%',
          border: `1px solid ${node.color}`,
          opacity: active ? 0.9 : 0.35,
          animation: 'ck-pulse-ring 2s ease-in-out infinite',
          transition: 'opacity 300ms',
        }} />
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
          <div style={{
            width: lineLen,
            height: 1,
            background: `linear-gradient(${isLeft ? '270deg' : '90deg'}, ${node.color}, transparent)`,
            flexShrink: 0,
          }} />
          <div style={{
            width: cardW,
            background: 'rgba(10,22,38,0.92)',
            border: `1px solid ${node.color}40`,
            backdropFilter: 'blur(12px)',
            padding: '14px 16px',
            flexShrink: 0,
          }}>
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

// ─── Chapter text (no tag line) ────────────────────────────────────────────────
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
      <h2 style={{
        fontFamily: "'Space Grotesk', system-ui, sans-serif",
        fontWeight: 800,
        fontSize: 'clamp(2rem, 5vw, 3.5rem)',
        lineHeight: 1.05,
        letterSpacing: '-0.03em',
        color: '#F4F2EC',
        marginBottom: '1rem',
        textShadow: '0 2px 40px rgba(6,14,24,0.95)',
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

// ─── CockpitFrame SVG — thicker struts, narrower viewing window ───────────────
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

      {/* Left strut — thicker for more immersion */}
      <polygon points="0,0 210,0 268,900 0,900" fill="rgba(6,14,24,0.88)" />
      <line x1="205" y1="0" x2="263" y2="900" stroke="url(#ck-brass-v)" strokeWidth="1.5" />
      <rect x="95" y="180" width="4" height="320" rx="2" fill="none" stroke="rgba(76,184,196,0.55)" strokeWidth="1" />
      <rect x="95" y="180" width="4" height="320" rx="2" fill="rgba(76,184,196,0.07)" />
      <polyline points="28,28 28,72 72,72" fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1" />
      <polyline points="28,872 28,828 72,828" fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1" />
      <line x1="50" y1="90" x2="170" y2="90" stroke="rgba(166,124,61,0.25)" strokeWidth="0.75" />
      <line x1="50" y1="810" x2="170" y2="810" stroke="rgba(166,124,61,0.25)" strokeWidth="0.75" />

      {/* Right strut — thicker for more immersion */}
      <polygon points="1440,0 1230,0 1172,900 1440,900" fill="rgba(6,14,24,0.88)" />
      <line x1="1235" y1="0" x2="1177" y2="900" stroke="url(#ck-brass-v)" strokeWidth="1.5" />
      <rect x="1341" y="180" width="4" height="320" rx="2" fill="none" stroke="rgba(76,184,196,0.55)" strokeWidth="1" />
      <rect x="1341" y="180" width="4" height="320" rx="2" fill="rgba(76,184,196,0.07)" />
      <polyline points="1412,28 1412,72 1368,72" fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1" />
      <polyline points="1412,872 1412,828 1368,828" fill="none" stroke="rgba(166,124,61,0.5)" strokeWidth="1" />
      <line x1="1270" y1="90" x2="1390" y2="90" stroke="rgba(166,124,61,0.25)" strokeWidth="0.75" />
      <line x1="1270" y1="810" x2="1390" y2="810" stroke="rgba(166,124,61,0.25)" strokeWidth="0.75" />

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
      <rect x="210" y="848" width="1020" height="52" fill="rgba(6,14,24,0.75)" />
      <line x1="210" y1="848" x2="1230" y2="848" stroke="url(#ck-brass-h)" strokeWidth="1" />
      <rect x="560" y="852" width="320" height="40" fill="rgba(10,22,38,0.85)" stroke="rgba(166,124,61,0.18)" strokeWidth="0.75" />
      {[624,672,720,768,816].map((x, i) => (
        <g key={i}>
          <circle cx={x} cy="872" r="4" fill="rgba(10,22,38,0.95)" stroke="rgba(201,214,227,0.28)" strokeWidth="0.75" />
          {i > 0 && <line x1={[624,672,720,768][i-1]} y1="872" x2={x} y2="872" stroke="rgba(166,124,61,0.28)" strokeWidth="0.5" strokeDasharray="3 2" />}
        </g>
      ))}
      <text x="232" y="872" fontFamily="'JetBrains Mono',monospace" fontSize="7" fill="rgba(201,214,227,0.18)" letterSpacing="1">INPUT → PARSE → GRAPH → PUBLISH</text>
      <text x="1060" y="872" fontFamily="'JetBrains Mono',monospace" fontSize="7" fill="rgba(201,214,227,0.18)" letterSpacing="1">v1.0.0</text>

      {/* Centre aperture — narrower viewing window */}
      <rect x="280" y="56" width="880" height="788" fill="none" stroke="rgba(201,214,227,0.04)" strokeWidth="1" />

      {/* Crosshair */}
      <g opacity="0.18">
        <line x1="695" y1="430" x2="725" y2="430" stroke="#A67C3D" strokeWidth="0.75" />
        <line x1="710" y1="415" x2="710" y2="445" stroke="#A67C3D" strokeWidth="0.75" />
        <circle cx="710" cy="430" r="10" fill="none" stroke="#A67C3D" strokeWidth="0.5" />
      </g>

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
