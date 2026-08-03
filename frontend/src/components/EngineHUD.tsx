/**
 * EngineHUD.tsx  v2 — Sazabi-style story walkthrough
 * ─────────────────────────────────────────────────────────────
 * After the schematic hero assembles, the HUD drives a series of
 * "live UI simulation" chapters.  Each chapter pins a mock product
 * interface (rendered purely in HTML/CSS, zero R3F) that shows the
 * REAL workflow of Schematic — just like Sazabi shows AR/VR cockpit
 * UI to tell its story.  The 3D canvas stays running underneath;
 * the story panels sit on top as positioned overlays.
 *
 * CHAPTER MAP (scroll 0 → 1)
 * ──────────────────────────
 *  0.00 – 0.08   enter-engine      (blank — canvas assembles)
 *  0.08 – 0.16   atmosphere        (coord readout + ambient)
 *  0.16 – 0.28   assembles         ("A system is not a screenshot")
 *  0.28 – 0.40   story-describe    [STORY 1] Live UI: describe your flow
 *  0.40 – 0.52   story-generate    [STORY 2] Live UI: scene generating
 *  0.52 – 0.62   story-publish     [STORY 3] Live UI: publish + share
 *  0.62 – 0.72   story-viewer      [STORY 4] Live UI: viewer embed preview
 *  0.72 – 0.80   worlds            (world-label marquee)
 *  0.80 – 0.88   presentation      ("Your customer experiences this")
 *  0.88 – 1.00   pricing           (full-screen pricing overlay)
 */

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { scrollAtom } from './SchematicEngine'

// ── scroll hook ────────────────────────────────────────────────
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

// ── chapter map ────────────────────────────────────────────────
const CHAPTERS = [
  { start: 0.00, end: 0.08, id: 'enter-engine'   },
  { start: 0.08, end: 0.16, id: 'atmosphere'     },
  { start: 0.16, end: 0.28, id: 'assembles'      },
  { start: 0.28, end: 0.40, id: 'story-describe' },
  { start: 0.40, end: 0.52, id: 'story-generate' },
  { start: 0.52, end: 0.62, id: 'story-publish'  },
  { start: 0.62, end: 0.72, id: 'story-viewer'   },
  { start: 0.72, end: 0.80, id: 'worlds'         },
  { start: 0.80, end: 0.88, id: 'presentation'   },
  { start: 0.88, end: 1.00, id: 'pricing'        },
]

function currentChapter(p: number) {
  return CHAPTERS.find(c => p >= c.start && p < c.end) ?? CHAPTERS[CHAPTERS.length - 1]
}

// ── coordinate readout ────────────────────────────────────────
function CoordReadout({ progress }: { progress: number }) {
  const x = (-18 + progress * 36).toFixed(2)
  const y = (4   - progress * 58).toFixed(2)
  const z = (30  - progress * 120).toFixed(2)
  return (
    <div style={{
      fontFamily:    "'JetBrains Mono', monospace",
      fontSize:      '0.65rem',
      letterSpacing: '0.12em',
      color:         'rgba(78,203,255,0.55)',
      lineHeight:    1.8,
      pointerEvents: 'none',
      userSelect:    'none',
    }}>
      <div>X {x}</div>
      <div>Y {y}</div>
      <div>Z {z}</div>
    </div>
  )
}

// ── packet ticker ─────────────────────────────────────────────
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
    <div style={{
      fontFamily:    "'JetBrains Mono', monospace",
      fontSize:      '0.6rem',
      letterSpacing: '0.1em',
      color:         'rgba(78,203,255,0.45)',
      opacity:       active ? 1 : 0,
      transition:    'opacity 600ms',
    }}>
      {packets[idx]}
    </div>
  )
}

// ── world label ───────────────────────────────────────────────
const WORLD_LABELS = ['WAREHOUSE', 'MANUFACTURING', 'CLOUD INFRA', 'ENERGY GRID', 'CYBERSECURITY']
function WorldLabel({ progress }: { progress: number }) {
  const within = progress > 0.72 && progress < 0.80
  const idx    = Math.floor(((progress - 0.72) / 0.08) * WORLD_LABELS.length)
  const label  = WORLD_LABELS[Math.min(idx, WORLD_LABELS.length - 1)]
  return (
    <div style={{
      position:      'absolute',
      bottom:        '14vh',
      left:          '50%',
      transform:     'translateX(-50%)',
      fontFamily:    "'JetBrains Mono', monospace",
      fontSize:      '0.7rem',
      letterSpacing: '0.38em',
      color:         'rgba(201,214,227,0.5)',
      textTransform: 'uppercase',
      opacity:       within ? 1 : 0,
      transition:    'opacity 400ms',
      pointerEvents: 'none',
    }}>
      {label}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════
// STORY PANELS — live UI simulation (the Sazabi-style chapters)
// ════════════════════════════════════════════════════════════════

// ── shared panel wrapper ──────────────────────────────────────
function StoryPanel({
  visible,
  chapterNum,
  label,
  children,
}: {
  visible:    boolean
  chapterNum: string
  label:      string
  children:   React.ReactNode
}) {
  return (
    <div style={{
      position:    'absolute',
      inset:       0,
      display:     'flex',
      alignItems:  'center',
      justifyContent: 'center',
      opacity:     visible ? 1 : 0,
      transform:   visible ? 'translateY(0)' : 'translateY(18px)',
      transition:  'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)',
      pointerEvents: visible ? 'auto' : 'none',
      zIndex:      20,
    }}>
      {/* Chapter number — top left */}
      <div style={{
        position:      'absolute',
        top:           '5rem',
        left:          '2rem',
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.55rem',
        letterSpacing: '0.28em',
        color:         'rgba(166,124,61,0.6)',
        textTransform: 'uppercase',
      }}>
        {chapterNum} — {label}
      </div>

      {/* Content */}
      {children}
    </div>
  )
}

// ── STORY 1: DESCRIBE ─────────────────────────────────────────
// Shows the Scene Builder form — user filling in stages
function StoryDescribe({ visible }: { visible: boolean }) {
  const [typed, setTyped] = useState('')
  const DEMO_TEXT = 'Order Placed → Warehouse Picking → Dispatch → Delivered'

  useEffect(() => {
    if (!visible) { setTyped(''); return }
    let i = 0
    const id = setInterval(() => {
      i++
      setTyped(DEMO_TEXT.slice(0, i))
      if (i >= DEMO_TEXT.length) clearInterval(id)
    }, 40)
    return () => clearInterval(id)
  }, [visible])

  const stages = [
    { icon: '📦', title: 'Order Placed',      desc: 'Customer places order via storefront',  color: '#A67C3D' },
    { icon: '🏭', title: 'Warehouse Picking', desc: 'Item located and retrieved from shelf',  color: '#1E6B8C' },
    { icon: '🚚', title: 'Dispatch',          desc: 'Parcel handed to courier for delivery',  color: '#6E8B5C' },
    { icon: '✅', title: 'Delivered',         desc: 'Package confirmed received by customer', color: '#A67C3D' },
  ]

  return (
    <StoryPanel visible={visible} chapterNum="01" label="DESCRIBE">
      <div style={{
        display:    'flex',
        gap:        '2rem',
        alignItems: 'flex-start',
        maxWidth:   900,
        width:      '90vw',
      }}>
        {/* Left: heading */}
        <div style={{ flex: '0 0 auto', maxWidth: 260 }}>
          <h2 style={{
            fontFamily:    "'Space Grotesk', system-ui, sans-serif",
            fontWeight:    800,
            fontSize:      'clamp(2rem, 4vw, 3.2rem)',
            lineHeight:    0.96,
            letterSpacing: '-0.03em',
            color:         '#F4F2EC',
            textTransform: 'uppercase',
            marginBottom:  '1rem',
            whiteSpace:    'pre-line',
          }}>
            {'Describe\nyour\nworkflow.'}
          </h2>
          <p style={{
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.62rem',
            letterSpacing: '0.14em',
            color:         'rgba(201,214,227,0.4)',
            lineHeight:    1.7,
          }}>
            Name each stage. Add a short description and pick an icon. Schematic handles the rest.
          </p>
        </div>

        {/* Right: mock builder UI */}
        <div style={{
          flex:          '1',
          background:    'rgba(6,14,24,0.85)',
          border:        '1px solid rgba(201,214,227,0.1)',
          backdropFilter: 'blur(16px)',
          padding:       '1.5rem',
          minWidth:      0,
        }}>
          {/* Mock toolbar */}
          <div style={{
            display:        'flex',
            justifyContent: 'space-between',
            alignItems:     'center',
            marginBottom:   '1rem',
            paddingBottom:  '0.75rem',
            borderBottom:   '1px solid rgba(201,214,227,0.07)',
          }}>
            <span style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.55rem',
              letterSpacing: '0.2em',
              color:         'rgba(166,124,61,0.7)',
            }}>SCENE BUILDER // LINEAR_PIPELINE</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {['UNDO','REDO','PREVIEW'].map(b => (
                <div key={b} style={{
                  padding:       '3px 8px',
                  border:        '1px solid rgba(201,214,227,0.12)',
                  fontFamily:    "'JetBrains Mono', monospace",
                  fontSize:      '0.45rem',
                  letterSpacing: '0.15em',
                  color:         'rgba(201,214,227,0.35)',
                }}>{b}</div>
              ))}
              <div style={{
                padding:       '3px 10px',
                background:    '#A67C3D',
                fontFamily:    "'JetBrains Mono', monospace",
                fontSize:      '0.45rem',
                letterSpacing: '0.15em',
                color:         '#060E18',
                fontWeight:    700,
              }}>PUBLISH</div>
            </div>
          </div>

          {/* Mock stage list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {stages.map((s, i) => (
              <div key={i} style={{
                display:    'flex',
                alignItems: 'center',
                gap:        10,
                padding:    '10px 12px',
                background: i === 0
                  ? 'rgba(166,124,61,0.06)'
                  : 'rgba(201,214,227,0.02)',
                border:     `1px solid ${i === 0
                  ? 'rgba(166,124,61,0.25)'
                  : 'rgba(201,214,227,0.06)'}`,
                opacity:    visible ? 1 : 0,
                transform:  visible ? 'translateX(0)' : 'translateX(-12px)',
                transition: `opacity 500ms ${i * 100 + 200}ms, transform 500ms ${i * 100 + 200}ms cubic-bezier(0.16,1,0.3,1)`,
              }}>
                <div style={{
                  width:      28,
                  height:     28,
                  display:    'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: `${s.color}18`,
                  border:     `1px solid ${s.color}35`,
                  fontSize:   '0.85rem',
                  flexShrink: 0,
                }}>{s.icon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontFamily:    "'Space Grotesk', system-ui, sans-serif",
                    fontWeight:    600,
                    fontSize:      '0.78rem',
                    color:         '#F4F2EC',
                    marginBottom:  2,
                  }}>{s.title}</p>
                  <p style={{
                    fontFamily:    "'JetBrains Mono', monospace",
                    fontSize:      '0.5rem',
                    letterSpacing: '0.06em',
                    color:         'rgba(201,214,227,0.35)',
                    overflow:      'hidden',
                    textOverflow:  'ellipsis',
                    whiteSpace:    'nowrap',
                  }}>{s.desc}</p>
                </div>
                <div style={{
                  fontFamily:    "'JetBrains Mono', monospace",
                  fontSize:      '0.5rem',
                  letterSpacing: '0.1em',
                  color:         'rgba(201,214,227,0.2)',
                }}>STAGE {String(i+1).padStart(2,'0')}</div>
              </div>
            ))}
          </div>

          {/* Typewriter input at bottom */}
          <div style={{
            marginTop:  '1rem',
            padding:    '8px 12px',
            border:     '1px solid rgba(166,124,61,0.3)',
            background: 'rgba(166,124,61,0.04)',
          }}>
            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.55rem',
              letterSpacing: '0.08em',
              color:         'rgba(166,124,61,0.8)',
            }}>
              {typed}
              <span style={{ opacity: 0.7, animation: 'blink 1s step-end infinite' }}>|</span>
            </p>
          </div>
        </div>
      </div>
    </StoryPanel>
  )
}

// ── STORY 2: GENERATE ─────────────────────────────────────────
// Shows the 3D scene generating in real time — connector lines snap
function StoryGenerate({ visible }: { visible: boolean }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!visible) { setStep(0); return }
    const id = setInterval(() => setStep(s => Math.min(s + 1, 5)), 500)
    return () => clearInterval(id)
  }, [visible])

  const nodes = [
    { label: 'ORDER PLACED',      x: 60,  color: '#A67C3D' },
    { label: 'PICKING',           x: 210, color: '#1E6B8C' },
    { label: 'DISPATCH',          x: 360, color: '#6E8B5C' },
    { label: 'DELIVERED',         x: 510, color: '#A67C3D' },
  ]

  return (
    <StoryPanel visible={visible} chapterNum="02" label="GENERATE">
      <div style={{
        display:    'flex',
        gap:        '2rem',
        alignItems: 'flex-start',
        maxWidth:   900,
        width:      '90vw',
      }}>
        {/* Left: heading */}
        <div style={{ flex: '0 0 auto', maxWidth: 260 }}>
          <h2 style={{
            fontFamily:    "'Space Grotesk', system-ui, sans-serif",
            fontWeight:    800,
            fontSize:      'clamp(2rem, 4vw, 3.2rem)',
            lineHeight:    0.96,
            letterSpacing: '-0.03em',
            color:         '#F4F2EC',
            textTransform: 'uppercase',
            marginBottom:  '1rem',
            whiteSpace:    'pre-line',
          }}>
            {'Watch it\nassemble\nlive.'}
          </h2>
          <p style={{
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.62rem',
            letterSpacing: '0.14em',
            color:         'rgba(201,214,227,0.4)',
            lineHeight:    1.7,
          }}>
            Connector lines snap into place as the schematic builds itself from your stage config.
          </p>
          {/* Generation log */}
          <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {[
              'Resolving template topology…',
              'Placing 4 stage nodes…',
              'Drawing connector paths…',
              'Binding packet animation…',
              'Attaching camera rig…',
              'Scene ready.',
            ].map((line, i) => (
              <p key={i} style={{
                fontFamily:    "'JetBrains Mono', monospace",
                fontSize:      '0.5rem',
                letterSpacing: '0.1em',
                color:         step > i
                  ? (i === 5 ? 'rgba(110,139,92,0.9)' : 'rgba(201,214,227,0.45)')
                  : 'rgba(201,214,227,0.12)',
                transition:    'color 400ms',
              }}>
                {step > i ? (i === 5 ? '✓ ' : '· ') : '  '}{line}
              </p>
            ))}
          </div>
        </div>

        {/* Right: mock 3D preview pane */}
        <div style={{
          flex:          '1',
          background:    'rgba(6,14,24,0.85)',
          border:        '1px solid rgba(201,214,227,0.1)',
          backdropFilter: 'blur(16px)',
          padding:       '1.5rem',
          minWidth:      0,
        }}>
          {/* CAD viewport header */}
          <div style={{
            display:        'flex',
            justifyContent: 'space-between',
            marginBottom:   '1rem',
            paddingBottom:  '0.75rem',
            borderBottom:   '1px solid rgba(201,214,227,0.07)',
          }}>
            <span style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.55rem',
              letterSpacing: '0.2em',
              color:         'rgba(166,124,61,0.7)',
            }}>3D PREVIEW — STAGE {String(Math.min(step, 4)).padStart(2,'0')} / 04</span>
            <span style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.5rem',
              letterSpacing: '0.15em',
              color:         step >= 5 ? 'rgba(110,139,92,0.8)' : 'rgba(78,203,255,0.5)',
              transition:    'color 500ms',
            }}>{step >= 5 ? 'READY' : 'BUILDING…'}</span>
          </div>

          {/* Schematic diagram — SVG connector lines snapping in */}
          <svg
            viewBox="0 0 600 140"
            width="100%"
            style={{ display: 'block', overflow: 'visible' }}
          >
            {/* Connector lines — appear with step */}
            {nodes.slice(0, -1).map((n, i) => (
              <line
                key={i}
                x1={n.x + 40} y1={70}
                x2={nodes[i + 1].x - 0} y2={70}
                stroke="rgba(201,214,227,0.25)"
                strokeWidth="1"
                strokeDasharray="4 3"
                opacity={step > i ? 1 : 0}
                style={{ transition: 'opacity 400ms' }}
              />
            ))}

            {/* Brass packet dot travelling */}
            {step >= 4 && (
              <circle
                cx={60 + ((step - 4) * 150)}
                cy={70}
                r={5}
                fill="#A67C3D"
                style={{ transition: 'cx 500ms cubic-bezier(0.16,1,0.3,1)' }}
              />
            )}

            {/* Nodes */}
            {nodes.map((n, i) => (
              <g key={i} opacity={step > i ? 1 : 0} style={{ transition: 'opacity 400ms' }}>
                <rect
                  x={n.x - 40} y={50}
                  width={80}   height={40}
                  rx={2}
                  fill={`${n.color}12`}
                  stroke={`${n.color}50`}
                  strokeWidth={1}
                />
                <text
                  x={n.x} y={74}
                  textAnchor="middle"
                  style={{
                    fontFamily:    "'JetBrains Mono', monospace",
                    fontSize:      '7px',
                    letterSpacing: '0.08em',
                    fill:          'rgba(201,214,227,0.7)',
                  }}
                >{n.label}</text>
                {/* Stage number */}
                <text
                  x={n.x - 30} y={60}
                  style={{
                    fontFamily:    "'JetBrains Mono', monospace",
                    fontSize:      '6px',
                    fill:          n.color,
                    opacity:       0.6,
                  }}
                >{String(i+1).padStart(2,'0')}</text>
              </g>
            ))}
          </svg>

          {/* Corner tick marks — CAD viewport style */}
          {[{ top: 0, left: 0 }, { top: 0, right: 0 }, { bottom: 0, left: 0 }, { bottom: 0, right: 0 }].map((pos, i) => (
            <div
              key={i}
              style={{
                position:    'absolute',
                width:        8, height: 8,
                borderTop:   i < 2 ? '1px solid rgba(201,214,227,0.15)' : 'none',
                borderBottom:i >= 2 ? '1px solid rgba(201,214,227,0.15)' : 'none',
                borderLeft:  i % 2 === 0 ? '1px solid rgba(201,214,227,0.15)' : 'none',
                borderRight: i % 2 === 1 ? '1px solid rgba(201,214,227,0.15)' : 'none',
                ...pos,
              }}
            />
          ))}
        </div>
      </div>
    </StoryPanel>
  )
}

// ── STORY 3: PUBLISH ──────────────────────────────────────────
// Shows publish + share link + embed snippet appearing
function StoryPublish({ visible }: { visible: boolean }) {
  const SHARE_URL = 'https://schematic.so/s/order-fulfillment-v2'
  const EMBED     = `<iframe src="${SHARE_URL}" width="100%" height="600" />`
  const [urlTyped,   setUrlTyped]   = useState('')
  const [embedTyped, setEmbedTyped] = useState('')
  const [published,  setPublished]  = useState(false)

  useEffect(() => {
    if (!visible) {
      setUrlTyped(''); setEmbedTyped(''); setPublished(false)
      return
    }
    const t1 = setTimeout(() => setPublished(true), 600)
    const t2 = setTimeout(() => {
      let i = 0
      const id = setInterval(() => {
        i++; setUrlTyped(SHARE_URL.slice(0, i))
        if (i >= SHARE_URL.length) clearInterval(id)
      }, 28)
      return () => clearInterval(id)
    }, 900)
    const t3 = setTimeout(() => {
      let i = 0
      const id = setInterval(() => {
        i++; setEmbedTyped(EMBED.slice(0, i))
        if (i >= EMBED.length) clearInterval(id)
      }, 18)
      return () => clearInterval(id)
    }, 1800)
    return () => [t1, t2, t3].forEach(clearTimeout)
  }, [visible])

  return (
    <StoryPanel visible={visible} chapterNum="03" label="PUBLISH">
      <div style={{
        display:    'flex',
        gap:        '2rem',
        alignItems: 'flex-start',
        maxWidth:   900,
        width:      '90vw',
      }}>
        <div style={{ flex: '0 0 auto', maxWidth: 260 }}>
          <h2 style={{
            fontFamily:    "'Space Grotesk', system-ui, sans-serif",
            fontWeight:    800,
            fontSize:      'clamp(2rem, 4vw, 3.2rem)',
            lineHeight:    0.96,
            letterSpacing: '-0.03em',
            color:         '#F4F2EC',
            textTransform: 'uppercase',
            marginBottom:  '1rem',
            whiteSpace:    'pre-line',
          }}>
            {'One click.\nLive\neverywhere.'}
          </h2>
          <p style={{
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.62rem',
            letterSpacing: '0.14em',
            color:         'rgba(201,214,227,0.4)',
            lineHeight:    1.7,
          }}>
            Hit publish. Get a shareable link and an embed snippet. Paste it anywhere — website, Notion, Confluence.
          </p>
        </div>

        <div style={{
          flex:           '1',
          background:     'rgba(6,14,24,0.85)',
          border:         '1px solid rgba(201,214,227,0.1)',
          backdropFilter: 'blur(16px)',
          padding:        '1.5rem',
          minWidth:       0,
        }}>
          {/* Publish status */}
          <div style={{
            display:        'flex',
            alignItems:     'center',
            gap:            10,
            marginBottom:   '1.25rem',
            padding:        '10px 14px',
            background:     published ? 'rgba(110,139,92,0.08)' : 'rgba(166,124,61,0.06)',
            border:         `1px solid ${published ? 'rgba(110,139,92,0.3)' : 'rgba(166,124,61,0.2)'}`,
            transition:     'all 600ms',
          }}>
            <div style={{
              width:      8, height: 8,
              borderRadius: '50%',
              background:  published ? '#6E8B5C' : '#A67C3D',
              boxShadow:   published ? '0 0 8px rgba(110,139,92,0.8)' : '0 0 8px rgba(166,124,61,0.6)',
              transition:  'all 500ms',
            }}/>
            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.58rem',
              letterSpacing: '0.15em',
              color:         published ? 'rgba(110,139,92,0.9)' : 'rgba(166,124,61,0.7)',
              transition:    'color 500ms',
            }}>{published ? '✓ PUBLISHED — SCENE IS LIVE' : '› PUBLISHING…'}</p>
          </div>

          {/* Share URL */}
          <p style={{
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.5rem',
            letterSpacing: '0.2em',
            color:         'rgba(166,124,61,0.5)',
            marginBottom:  6,
          }}>SHARE LINK</p>
          <div style={{
            padding:       '8px 12px',
            background:    'rgba(166,124,61,0.04)',
            border:        '1px solid rgba(166,124,61,0.2)',
            marginBottom:  '1.25rem',
          }}>
            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.58rem',
              color:         'rgba(201,214,227,0.6)',
              wordBreak:     'break-all',
            }}>
              {urlTyped}<span style={{ opacity: 0.6 }}>|</span>
            </p>
          </div>

          {/* Embed snippet */}
          <p style={{
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.5rem',
            letterSpacing: '0.2em',
            color:         'rgba(166,124,61,0.5)',
            marginBottom:  6,
          }}>EMBED SNIPPET</p>
          <div style={{
            padding:    '10px 12px',
            background: 'rgba(30,107,140,0.06)',
            border:     '1px solid rgba(30,107,140,0.2)',
          }}>
            <p style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize:   '0.52rem',
              color:      'rgba(78,203,255,0.5)',
              wordBreak:  'break-all',
              lineHeight: 1.6,
            }}>
              {embedTyped}<span style={{ opacity: 0.5 }}>|</span>
            </p>
          </div>
        </div>
      </div>
    </StoryPanel>
  )
}

// ── STORY 4: VIEWER ───────────────────────────────────────────
// Shows the scroll-driven viewer from the visitor's perspective
function StoryViewer({ visible }: { visible: boolean }) {
  const [viewerStep, setViewerStep] = useState(0)
  useEffect(() => {
    if (!visible) { setViewerStep(0); return }
    const id = setInterval(() => setViewerStep(s => (s + 1) % 4), 1400)
    return () => clearInterval(id)
  }, [visible])

  const stages = [
    { label: 'ORDER PLACED',      color: '#A67C3D', icon: '📦' },
    { label: 'WAREHOUSE PICKING', color: '#1E6B8C', icon: '🏭' },
    { label: 'DISPATCH',          color: '#6E8B5C', icon: '🚚' },
    { label: 'DELIVERED',         color: '#A67C3D', icon: '✅' },
  ]
  const active = stages[viewerStep]

  return (
    <StoryPanel visible={visible} chapterNum="04" label="VIEWER">
      <div style={{
        display:    'flex',
        gap:        '2rem',
        alignItems: 'flex-start',
        maxWidth:   900,
        width:      '90vw',
      }}>
        <div style={{ flex: '0 0 auto', maxWidth: 260 }}>
          <h2 style={{
            fontFamily:    "'Space Grotesk', system-ui, sans-serif",
            fontWeight:    800,
            fontSize:      'clamp(2rem, 4vw, 3.2rem)',
            lineHeight:    0.96,
            letterSpacing: '-0.03em',
            color:         '#F4F2EC',
            textTransform: 'uppercase',
            marginBottom:  '1rem',
            whiteSpace:    'pre-line',
          }}>
            {'Your visitor\nscrolls.\nIt plays.'}
          </h2>
          <p style={{
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.62rem',
            letterSpacing: '0.14em',
            color:         'rgba(201,214,227,0.4)',
            lineHeight:    1.7,
          }}>
            As they scroll, the camera moves through each stage. A brass packet traces the path. No video. No click-through deck.
          </p>
          {/* Progress dots */}
          <div style={{ display: 'flex', gap: 8, marginTop: '1.5rem' }}>
            {stages.map((s, i) => (
              <div key={i} style={{
                width:      viewerStep === i ? 24 : 8,
                height:     3,
                background: viewerStep === i ? '#A67C3D' : 'rgba(201,214,227,0.15)',
                transition: 'all 400ms cubic-bezier(0.16,1,0.3,1)',
                borderRadius: 2,
              }}/>
            ))}
          </div>
        </div>

        {/* Right: mock viewer frame */}
        <div style={{
          flex:           '1',
          background:     'rgba(6,14,24,0.85)',
          border:         '1px solid rgba(201,214,227,0.1)',
          backdropFilter: 'blur(16px)',
          padding:        '1.5rem',
          minWidth:       0,
          position:       'relative',
        }}>
          {/* Viewer header */}
          <div style={{
            display:        'flex',
            justifyContent: 'space-between',
            marginBottom:   '1rem',
            paddingBottom:  '0.75rem',
            borderBottom:   '1px solid rgba(201,214,227,0.07)',
          }}>
            <span style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.55rem',
              letterSpacing: '0.2em',
              color:         'rgba(166,124,61,0.7)',
            }}>VIEWER — ORDER FULFILLMENT FLOW</span>
            <span style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.5rem',
              letterSpacing: '0.15em',
              color:         'rgba(201,214,227,0.3)',
            }}>STAGE {String(viewerStep + 1).padStart(2,'0')} / 04</span>
          </div>

          {/* Active stage display */}
          <div style={{
            textAlign:  'center',
            padding:    '2rem 1rem',
          }}>
            <div style={{
              fontSize:     '2.5rem',
              marginBottom: '0.75rem',
              transition:   'all 400ms',
            }}>{active.icon}</div>
            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.55rem',
              letterSpacing: '0.3em',
              color:         active.color,
              marginBottom:  '0.5rem',
              transition:    'color 400ms',
            }}>{active.label}</p>
            <div style={{
              width:        '60%',
              margin:       '0.75rem auto 0',
              height:       '1px',
              background:   `linear-gradient(to right, transparent, ${active.color}60, transparent)`,
              transition:   'all 400ms',
            }}/>
          </div>

          {/* Stage navigation dots */}
          <div style={{
            display:        'flex',
            justifyContent: 'center',
            gap:            12,
          }}>
            {stages.map((s, i) => (
              <div key={i} style={{
                width:      i === viewerStep ? 8 : 5,
                height:     i === viewerStep ? 8 : 5,
                borderRadius: '50%',
                background: i === viewerStep ? s.color : 'rgba(201,214,227,0.15)',
                boxShadow:  i === viewerStep ? `0 0 8px ${s.color}` : 'none',
                transition: 'all 400ms',
              }}/>
            ))}
          </div>

          {/* Brass progress bar — left edge of viewer */}
          <div style={{
            position:   'absolute',
            left:       0,
            top:        0,
            bottom:     0,
            width:      2,
            background: 'rgba(201,214,227,0.05)',
          }}>
            <div style={{
              position:   'absolute',
              top:        0,
              left:       0,
              width:      '100%',
              height:     `${((viewerStep + 1) / 4) * 100}%`,
              background: '#A67C3D',
              transition: 'height 700ms cubic-bezier(0.16,1,0.3,1)',
            }}/>
          </div>
        </div>
      </div>
    </StoryPanel>
  )
}

// ════════════════════════════════════════════════════════════════
// PRICING OVERLAY — Indian Rupee, affordable tiers
// ════════════════════════════════════════════════════════════════
function PricingOverlay({
  progress,
  navigate,
}: {
  progress: number
  navigate: (p: string) => void
}) {
  const visible = progress >= 0.88

  const plans = [
    {
      name:     'SOLO',
      price:    '₹0',
      period:   '',
      note:     'Free forever',
      features: [
        '3 scenes',
        'Linear template only',
        'Public share link',
        'Community support',
      ],
      cta:      'Start Free',
      featured: false,
    },
    {
      name:     'STUDIO',
      price:    '₹999',
      period:   '/mo',
      note:     'Most popular for startups',
      features: [
        'Unlimited scenes',
        'All 4 templates',
        'Private share + embed',
        'Analytics dashboard',
        'Priority support',
      ],
      cta:      'Start Trial',
      featured: true,
    },
    {
      name:     'TEAM',
      price:    '₹1,999',
      period:   '/mo',
      note:     'Up to 10 members',
      features: [
        'Everything in Studio',
        '10 team seats',
        'Presentation Mode',
        'Markdown compiler',
        'Custom branding',
      ],
      cta:      'Start Trial',
      featured: false,
    },
  ]

  return (
    <div
      style={{
        position:      'absolute',
        inset:         0,
        display:       'flex',
        flexDirection: 'column',
        alignItems:    'center',
        justifyContent:'center',
        opacity:       visible ? 1 : 0,
        transition:    'opacity 800ms',
        pointerEvents: visible ? 'auto' : 'none',
        zIndex:        30,
        background:    visible
          ? 'radial-gradient(ellipse at center, rgba(6,14,24,0.94) 0%, rgba(6,14,24,0.99) 100%)'
          : 'transparent',
      }}
    >
      {/* Label */}
      <p style={{
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.6rem',
        letterSpacing: '0.32em',
        color:         '#A67C3D',
        marginBottom:  '0.5rem',
        textTransform: 'uppercase',
      }}>SCHEMATIC // PRICING</p>

      <h2 style={{
        fontFamily:    "'Space Grotesk', system-ui, sans-serif",
        fontWeight:    800,
        fontSize:      'clamp(1.6rem, 3vw, 2.4rem)',
        letterSpacing: '-0.03em',
        color:         '#F4F2EC',
        marginBottom:  '0.5rem',
        textAlign:     'center',
      }}>Start building your explainer.</h2>

      <p style={{
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.58rem',
        letterSpacing: '0.1em',
        color:         'rgba(201,214,227,0.35)',
        marginBottom:  '2.5rem',
        textAlign:     'center',
      }}>All prices in Indian Rupees · Cancel any time</p>

      {/* Plan cards */}
      <div style={{
        display:        'flex',
        gap:            '1.25rem',
        flexWrap:       'wrap',
        justifyContent: 'center',
        maxWidth:       860,
        width:          '92vw',
      }}>
        {plans.map((plan, i) => (
          <div
            key={plan.name}
            style={{
              flex:          `0 0 ${plan.featured ? 220 : 200}px`,
              border:        plan.featured
                ? '1px solid rgba(166,124,61,0.55)'
                : '1px solid rgba(30,107,140,0.3)',
              padding:       '1.75rem 1.5rem',
              textAlign:     'left',
              opacity:       visible ? 1 : 0,
              transform:     visible ? 'translateY(0)' : 'translateY(22px)',
              transition:    `opacity 700ms ${i * 110}ms, transform 700ms ${i * 110}ms cubic-bezier(0.16,1,0.3,1)`,
              background:    plan.featured
                ? 'rgba(166,124,61,0.06)'
                : 'rgba(13,38,64,0.35)',
              position:      'relative',
            }}
          >
            {/* Most popular badge */}
            {plan.featured && (
              <div style={{
                position:      'absolute',
                top:           -10,
                left:          '50%',
                transform:     'translateX(-50%)',
                background:    '#A67C3D',
                padding:       '2px 12px',
                fontFamily:    "'JetBrains Mono', monospace",
                fontSize:      '0.45rem',
                letterSpacing: '0.2em',
                color:         '#060E18',
                fontWeight:    700,
                whiteSpace:    'nowrap',
              }}>MOST POPULAR</div>
            )}

            {/* Plan name */}
            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.55rem',
              letterSpacing: '0.28em',
              color:         'rgba(201,214,227,0.45)',
              marginBottom:  '0.75rem',
              textTransform: 'uppercase',
            }}>{plan.name}</p>

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 3, marginBottom: '0.2rem' }}>
              <span style={{
                fontFamily:    "'Space Grotesk', system-ui, sans-serif",
                fontWeight:    800,
                fontSize:      'clamp(1.8rem, 3.5vw, 2.6rem)',
                color:         plan.featured ? '#A67C3D' : '#C9D6E3',
                lineHeight:    1,
              }}>{plan.price}</span>
              {plan.period && (
                <span style={{
                  fontFamily:    "'JetBrains Mono', monospace",
                  fontSize:      '0.55rem',
                  color:         'rgba(201,214,227,0.35)',
                }}>{plan.period}</span>
              )}
            </div>
            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.5rem',
              letterSpacing: '0.08em',
              color:         'rgba(201,214,227,0.3)',
              marginBottom:  '1.25rem',
            }}>{plan.note}</p>

            {/* Features */}
            <div style={{
              height:        1,
              background:    plan.featured ? 'rgba(166,124,61,0.2)' : 'rgba(201,214,227,0.06)',
              marginBottom:  '1rem',
            }}/>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7, marginBottom: '1.5rem' }}>
              {plan.features.map(f => (
                <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <div style={{
                    width:      4, height: 4,
                    borderRadius: '50%',
                    background: plan.featured ? '#A67C3D' : 'rgba(30,107,140,0.7)',
                    flexShrink: 0,
                  }}/>
                  <span style={{
                    fontFamily:    "'JetBrains Mono', monospace",
                    fontSize:      '0.52rem',
                    letterSpacing: '0.06em',
                    color:         'rgba(201,214,227,0.5)',
                  }}>{f}</span>
                </li>
              ))}
            </ul>

            {/* CTA */}
            <button
              onClick={() => navigate('/register')}
              style={{
                width:         '100%',
                padding:       '0.6rem',
                background:    plan.featured ? '#A67C3D' : 'transparent',
                border:        `1px solid ${plan.featured ? '#A67C3D' : 'rgba(30,107,140,0.4)'}`,
                color:         plan.featured ? '#060E18' : '#C9D6E3',
                fontFamily:    "'JetBrains Mono', monospace",
                fontSize:      '0.6rem',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                fontWeight:    700,
                cursor:        'pointer',
                transition:    'filter 200ms',
              }}
              onMouseEnter={e => (e.currentTarget.style.filter = 'brightness(1.2)')}
              onMouseLeave={e => (e.currentTarget.style.filter = 'brightness(1)')}
            >{plan.cta}</button>
          </div>
        ))}
      </div>

      {/* Footer links */}
      <div style={{
        position:      'absolute',
        bottom:        '2.5rem',
        display:       'flex',
        gap:           '2rem',
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.55rem',
        letterSpacing: '0.2em',
        color:         'rgba(201,214,227,0.25)',
      }}>
        {['PLATFORM STATUS', 'GITHUB', 'API DOCS', 'ROADMAP'].map(l => (
          <a
            key={l}
            href="#"
            style={{ color: 'inherit', textDecoration: 'none' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'rgba(201,214,227,0.65)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(201,214,227,0.25)')}
          >{l}</a>
        ))}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════
// MAIN HUD
// ════════════════════════════════════════════════════════════════
export default function EngineHUD() {
  const progress = useScrollProgress()
  const navigate = useNavigate()
  const ch = currentChapter(progress)

  // Simple chapters (non-story) still get their headline/sub/CTA
  const SIMPLE_CONTENT: Record<string, {
    headline?: string
    sub?:      string
    cta?:      { label: string; path: string }
    coords?:   boolean
  }> = {
    'enter-engine': {},
    'atmosphere':   { coords: true },
    'assembles': {
      headline: 'A SYSTEM\nIS NOT\nA SCREENSHOT.',
      cta:      { label: 'BEGIN BUILDING', path: '/register' },
      coords:   true,
    },
    'worlds': {
      sub:    'TRAVERSING DOMAINS',
      coords: true,
    },
    'presentation': {
      headline: 'YOUR CUSTOMER\nEXPERIENCES THIS.',
    },
  }

  const data       = SIMPLE_CONTENT[ch.id] ?? {}
  const isSimple   = ch.id in SIMPLE_CONTENT
  const isStory    = ch.id.startsWith('story-')
  const isPricing  = ch.id === 'pricing'
  const showCoords = Boolean(data.coords)

  return (
    <div style={{
      position: 'fixed',
      inset:    0,
      zIndex:   10,
      pointerEvents: 'none',
    }}>
      {/* ── coord readout (top left) */}
      <div style={{
        position:   'absolute',
        top:        '5rem',
        left:       '2rem',
        opacity:    showCoords ? 1 : 0,
        transition: 'opacity 600ms',
      }}>
        <CoordReadout progress={progress} />
      </div>

      {/* ── system label (top right) */}
      <div style={{
        position:      'absolute',
        top:           '5rem',
        right:         '2rem',
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.6rem',
        letterSpacing: '0.2em',
        color:         'rgba(166,124,61,0.6)',
        textAlign:     'right',
        opacity:       progress > 0.05 && progress < 0.88 ? 1 : 0,
        transition:    'opacity 600ms',
      }}>
        SCHEMATIC ENGINE v1.0<br />
        <span style={{ color: 'rgba(78,203,255,0.45)' }}>SYS OK</span>
      </div>

      {/* ── chapter progress bar (left edge) */}
      <div style={{
        position:   'absolute',
        left:       '1.2rem',
        top:        '50%',
        transform:  'translateY(-50%)',
        height:     '30vh',
        width:      1,
        background: 'rgba(30,107,140,0.2)',
        opacity:    progress > 0.05 && progress < 0.88 ? 1 : 0,
        transition: 'opacity 600ms',
      }}>
        <div style={{
          position:   'absolute',
          top:        0, left: 0,
          width:      '100%',
          height:     `${progress * 100}%`,
          background: '#1E6B8C',
          transition: 'height 200ms',
        }}/>
      </div>

      {/* ── world label */}
      <WorldLabel progress={progress} />

      {/* ── packet ticker (bottom right) */}
      <div style={{ position: 'absolute', bottom: '4rem', right: '2rem', pointerEvents: 'none' }}>
        <PacketTicker active={ch.id === 'story-generate'} />
      </div>

      {/* ── simple chapters: headline + sub + CTA */}
      {isSimple && (
        <div style={{
          position:      'absolute',
          inset:         0,
          display:       'flex',
          flexDirection: 'column',
          alignItems:    'center',
          justifyContent:'flex-start',
          paddingTop:    '20vh',
          gap:           '1.5rem',
          pointerEvents: 'none',
        }}>
          {data.headline && (
            <h2 style={{
              fontFamily:    "'Space Grotesk', system-ui, sans-serif",
              fontWeight:    800,
              fontSize:      'clamp(2.8rem, 7vw, 6rem)',
              lineHeight:    0.94,
              letterSpacing: '-0.04em',
              color:         '#F4F2EC',
              textTransform: 'uppercase',
              textAlign:     'center',
              maxWidth:      820,
              textShadow:    '0 2px 40px rgba(6,14,24,0.98)',
              whiteSpace:    'pre-line',
              pointerEvents: 'none',
            }}>{data.headline}</h2>
          )}
          {data.sub && (
            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.7rem',
              letterSpacing: '0.22em',
              color:         'rgba(201,214,227,0.5)',
              textTransform: 'uppercase',
              pointerEvents: 'none',
            }}>{data.sub}</p>
          )}
          {data.cta && (
            <button
              onClick={() => navigate(data.cta!.path)}
              style={{
                marginTop:     '0.5rem',
                padding:       '0.75rem 2.5rem',
                background:    '#A67C3D',
                border:        'none',
                color:         '#060E18',
                fontFamily:    "'JetBrains Mono', monospace",
                fontSize:      '0.72rem',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                fontWeight:    700,
                cursor:        'pointer',
                transition:    'filter 200ms',
                pointerEvents: 'auto',
              }}
              onMouseEnter={e => (e.currentTarget.style.filter = 'brightness(1.18)')}
              onMouseLeave={e => (e.currentTarget.style.filter = 'brightness(1)')}
            >{data.cta.label}</button>
          )}
        </div>
      )}

      {/* ── STORY PANELS — the Sazabi-style product walkthrough */}
      <StoryDescribe visible={ch.id === 'story-describe'} />
      <StoryGenerate visible={ch.id === 'story-generate'} />
      <StoryPublish  visible={ch.id === 'story-publish'}  />
      <StoryViewer   visible={ch.id === 'story-viewer'}   />

      {/* ── PRICING OVERLAY */}
      <PricingOverlay progress={progress} navigate={navigate} />
    </div>
  )
}
