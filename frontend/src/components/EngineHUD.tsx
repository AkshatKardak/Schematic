/**
 * EngineHUD.tsx  v3 — Sazabi-style story walkthrough & full-app spatial cursor
 * ─────────────────────────────────────────────────────────────
 * After the schematic hero assembles, the HUD drives a series of
 * "live UI simulation" chapters. Each chapter pins a mock product
 * interface (rendered purely in HTML/CSS, zero R3F) that shows the
 * REAL workflow of Schematic — just like Sazabi shows AR/VR cockpit
 * UI to tell its story. The 3D canvas stays running underneath;
 * the story panels sit on top as positioned overlays with liquid 3D tilt.
 *
 * CHAPTER MAP (scroll 0 → 1)
 * ──────────────────────────
 *  0.00 – 0.08   enter-engine       (blank — canvas assembles)
 *  0.08 – 0.16   atmosphere         (coord readout + ambient)
 *  0.16 – 0.28   assembles          ("A system is not a screenshot")
 *  0.28 – 0.38   story-describe     [STORY 1] Live UI: describe your flow
 *  0.38 – 0.48   story-generate     [STORY 2] Live UI: scene generating
 *  0.48 – 0.58   story-publish      [STORY 3] Live UI: publish + share
 *  0.58 – 0.68   story-viewer       [STORY 4] Live UI: viewer embed preview
 *  0.68 – 0.78   product-templates  [STORY 5] Live UI: Product Templates & Examples Showcase
 *  0.78 – 0.88   presentation       ("Your customer experiences this")
 *  0.88 – 1.00   pricing            (full-screen pricing overlay)
 */

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { scrollAtom } from './SchematicEngine'
import { useSpatialPointer } from '../lib/useSpatialPointer'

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
  { start: 0.00, end: 0.08, id: 'enter-engine'      },
  { start: 0.08, end: 0.16, id: 'atmosphere'        },
  { start: 0.16, end: 0.28, id: 'assembles'         },
  { start: 0.28, end: 0.38, id: 'story-describe'    },
  { start: 0.38, end: 0.48, id: 'story-generate'    },
  { start: 0.48, end: 0.58, id: 'story-publish'     },
  { start: 0.58, end: 0.68, id: 'story-viewer'      },
  { start: 0.68, end: 0.78, id: 'product-templates' },
  { start: 0.78, end: 0.88, id: 'presentation'      },
  { start: 0.88, end: 1.00, id: 'pricing'           },
]

function currentChapter(p: number) {
  return CHAPTERS.find(c => p >= c.start && p < c.end) ?? CHAPTERS[CHAPTERS.length - 1]
}

// ── coordinate readout ────────────────────────────────────────
function CoordReadout({ progress, pointer }: { progress: number; pointer: any }) {
  const x = (-18 + progress * 36 + pointer.x * 4).toFixed(2)
  const y = (4   - progress * 58 + pointer.y * 4).toFixed(2)
  const z = (30  - progress * 120).toFixed(2)
  return (
    <div style={{
      fontFamily:    "'JetBrains Mono', monospace",
      fontSize:      '0.65rem',
      letterSpacing: '0.12em',
      color:         'rgba(78,203,255,0.75)',
      lineHeight:    1.8,
      pointerEvents: 'none',
      userSelect:    'none',
    }}>
      <div>X {x}</div>
      <div>Y {y}</div>
      <div>Z {z}</div>
      <div style={{ fontSize: '0.55rem', opacity: 0.6, marginTop: 4 }}>
        PITCH {pointer.rotateX.toFixed(1)}° · YAW {pointer.rotateY.toFixed(1)}°
      </div>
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
      color:         'rgba(78,203,255,0.6)',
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
  const within = progress > 0.78 && progress < 0.88
  const idx    = Math.floor(((progress - 0.78) / 0.10) * WORLD_LABELS.length)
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
      color:         'rgba(201,214,227,0.6)',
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
  pointer,
}: {
  visible:    boolean
  chapterNum: string
  label:      string
  children:   React.ReactNode
  pointer:    any
}) {
  return (
    <div style={{
      position:      'absolute',
      inset:         0,
      display:       'flex',
      alignItems:    'center',
      justifyContent:'center',
      padding:       '2rem',
      opacity:       visible ? 1 : 0,
      transform:     visible ? 'scale(1) translateY(0)' : 'scale(0.96) translateY(24px)',
      transition:    'opacity 700ms cubic-bezier(0.16,1,0.3,1), transform 700ms cubic-bezier(0.16,1,0.3,1)',
      pointerEvents: visible ? 'auto' : 'none',
      zIndex:        20,
    }}>
      <div style={{
        width:        'min(92vw, 760px)',
        background:   'rgba(6, 14, 24, 0.88)',
        border:       '1px solid rgba(78, 203, 255, 0.25)',
        borderRadius: 12,
        boxShadow:    '0 24px 80px rgba(0,0,0,0.6), 0 0 1px rgba(78,203,255,0.4)',
        backdropFilter:'blur(16px)',
        overflow:     'hidden',
        display:      'flex',
        flexDirection:'column',
        // Liquid spatial 3D cursor tilt across all sections
        transform:    `perspective(1000px) rotateX(${pointer.rotateX * 0.25}deg) rotateY(${pointer.rotateY * 0.25}deg) translate3d(${pointer.px * 0.15}px, ${pointer.py * 0.15}px, 0)`,
        transition:   'transform 140ms cubic-bezier(0.16,1,0.3,1)',
      }}>
        {/* Panel chrome header */}
        <div style={{
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'between',
          padding:        '0.75rem 1.25rem',
          borderBottom:   '1px solid rgba(78, 203, 255, 0.15)',
          background:     'rgba(14, 34, 56, 0.6)',
        }}>
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#B55239' }} />
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#A67C3D' }} />
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#6E8B5C' }} />
          </div>
          <div style={{
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.6rem',
            letterSpacing: '0.22em',
            color:         '#4CB8C4',
            textTransform: 'uppercase',
            flex:          1,
            textAlign:     'center',
          }}>
            {chapterNum} // {label}
          </div>
          <div style={{
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.55rem',
            color:         'rgba(201,214,227,0.4)',
          }}>
            3D LIVE SIM
          </div>
        </div>

        {/* Panel body */}
        <div style={{ padding: '1.75rem', position: 'relative' }}>
          {children}
        </div>
      </div>
    </div>
  )
}

// ── Story 1: Describe Flow ─────────────────────────────────────
function StoryDescribe({ visible, pointer }: { visible: boolean; pointer: any }) {
  const [text, setText] = useState('')
  const sample = `## Order Processing Flow
1. Customer Checkout
   Payment authorization & inventory check
2. Warehouse Packing
   Zone A robotics picking & QA scan
3. Carrier Dispatch
   Last-mile carrier handoff & tracking update`

  useEffect(() => {
    if (!visible) { setText(''); return }
    let i = 0
    const id = setInterval(() => {
      setText(sample.slice(0, i))
      i += 3
      if (i > sample.length) clearInterval(id)
    }, 20)
    return () => clearInterval(id)
  }, [visible])

  return (
    <StoryPanel visible={visible} chapterNum="CHAPTER 01" label="DESCRIBE PROCESS" pointer={pointer}>
      <p style={{
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.65rem',
        letterSpacing: '0.15em',
        color:         '#A67C3D',
        marginBottom:  '0.5rem',
        textTransform: 'uppercase',
      }}>01 // TEXT-TO-SCHEMATIC PARSER</p>
      <h3 style={{
        fontFamily:    "'Space Grotesk', system-ui, sans-serif",
        fontSize:      '1.3rem',
        fontWeight:    700,
        color:         '#F4F2EC',
        marginBottom:  '1rem',
      }}>Paste markdown. Get a 3D pipeline.</h3>

      <div style={{
        background:   'rgba(9, 21, 37, 0.9)',
        border:       '1px solid rgba(48, 70, 92, 0.6)',
        borderRadius: 6,
        padding:      '1rem',
        fontFamily:   "'JetBrains Mono', monospace",
        fontSize:     '0.7rem',
        color:        '#4CB8C4',
        whiteSpace:   'pre-wrap',
        minHeight:    130,
        lineHeight:   1.6,
      }}>
        {text}
        <span style={{ animation: 'blink 1s infinite' }}>|</span>
      </div>
    </StoryPanel>
  )
}

// ── Story 2: Generate Scene ────────────────────────────────────
function StoryGenerate({ visible, pointer }: { visible: boolean; pointer: any }) {
  return (
    <StoryPanel visible={visible} chapterNum="CHAPTER 02" label="3D COMPILER" pointer={pointer}>
      <p style={{
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.65rem',
        letterSpacing: '0.15em',
        color:         '#6E8B5C',
        marginBottom:  '0.5rem',
        textTransform: 'uppercase',
      }}>02 // REALTIME TOPOLOGY SOLVER</p>
      <h3 style={{
        fontFamily:    "'Space Grotesk', system-ui, sans-serif",
        fontSize:      '1.3rem',
        fontWeight:    700,
        color:         '#F4F2EC',
        marginBottom:  '1rem',
      }}>Instant 3D spatial layout & vector nodes.</h3>

      <div style={{
        display:        'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap:            '0.75rem',
        marginTop:      '1rem',
      }}>
        {[
          { title: 'STAGE 01', name: 'Checkout', status: 'RESOLVED', col: '#4CB8C4' },
          { title: 'STAGE 02', name: 'Packing',  status: 'SOLVED',   col: '#A67C3D' },
          { title: 'STAGE 03', name: 'Dispatch', status: 'ROUTED',   col: '#6E8B5C' },
        ].map(s => (
          <div key={s.title} style={{
            background:   'rgba(9, 21, 37, 0.8)',
            border:       `1px solid ${s.col}`,
            borderRadius: 6,
            padding:      '0.75rem',
            textAlign:    'left',
          }}>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.55rem', color: s.col }}>{s.title}</span>
            <h4 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.9rem', color: '#F4F2EC', margin: '4px 0' }}>{s.name}</h4>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.55rem', color: 'rgba(201,214,227,0.5)' }}>// {s.status}</span>
          </div>
        ))}
      </div>
    </StoryPanel>
  )
}

// ── Story 3: Publish & Share ───────────────────────────────────
function StoryPublish({ visible, pointer }: { visible: boolean; pointer: any }) {
  const [copied, setCopied] = useState(false)
  return (
    <StoryPanel visible={visible} chapterNum="CHAPTER 03" label="ONE-CLICK PUBLISH" pointer={pointer}>
      <p style={{
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.65rem',
        letterSpacing: '0.15em',
        color:         '#4CB8C4',
        marginBottom:  '0.5rem',
        textTransform: 'uppercase',
      }}>03 // EMBED & PUBLIC LINK GENERATOR</p>
      <h3 style={{
        fontFamily:    "'Space Grotesk', system-ui, sans-serif",
        fontSize:      '1.3rem',
        fontWeight:    700,
        color:         '#F4F2EC',
        marginBottom:  '1rem',
      }}>Embed on product sites or pitch decks.</h3>

      <div style={{
        background:   'rgba(9, 21, 37, 0.9)',
        border:       '1px solid rgba(48, 70, 92, 0.6)',
        borderRadius: 6,
        padding:      '0.75rem 1rem',
        display:      'flex',
        alignItems:   'center',
        justifyContent:'space-between',
      }}>
        <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.7rem', color: '#C9D6E3' }}>
          https://schematic.build/p/order-fulfillment-3d
        </code>
        <button
          onClick={() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }}
          style={{
            background:    copied ? '#6E8B5C' : '#A67C3D',
            border:        'none',
            borderRadius:  4,
            padding:       '0.35rem 0.75rem',
            fontFamily:    "'JetBrains Mono', monospace",
            fontSize:      '0.6rem',
            color:         '#060E18',
            fontWeight:    700,
          }}
        >
          {copied ? 'COPIED ✓' : 'COPY LINK'}
        </button>
      </div>
    </StoryPanel>
  )
}

// ── Story 4: Viewer Embed Preview ──────────────────────────────
function StoryViewer({ visible, pointer }: { visible: boolean; pointer: any }) {
  return (
    <StoryPanel visible={visible} chapterNum="CHAPTER 04" label="INTERACTIVE VIEWER" pointer={pointer}>
      <p style={{
        fontFamily:    "'JetBrains Mono', monospace",
        fontSize:      '0.65rem',
        letterSpacing: '0.15em',
        color:         '#A67C3D',
        marginBottom:  '0.5rem',
        textTransform: 'uppercase',
      }}>04 // DETERMINISTIC SCROLL PLAYBACK</p>
      <h3 style={{
        fontFamily:    "'Space Grotesk', system-ui, sans-serif",
        fontSize:      '1.3rem',
        fontWeight:    700,
        color:         '#F4F2EC',
        marginBottom:  '1rem',
      }}>Scroll-driven 3D camera & brass packet motion.</h3>

      <div style={{
        background:   'rgba(9, 21, 37, 0.9)',
        border:       '1px dashed rgba(166, 124, 61, 0.5)',
        borderRadius: 6,
        padding:      '1rem',
        textAlign:    'center',
      }}>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.65rem', color: '#4CB8C4' }}>
          [EMBEDDED IFRAME PREVIEW: 100% RESPONSIVE]
        </span>
      </div>
    </StoryPanel>
  )
}

// ════════════════════════════════════════════════════════════════
// STORY 5: PRODUCT TOPOLOGY TEMPLATES & EXAMPLES SHOWCASE
// ════════════════════════════════════════════════════════════════
function ProductTemplatesSection({ visible, pointer, navigate }: { visible: boolean; pointer: any; navigate: any }) {
  const [selectedCat, setSelectedCat] = useState('ALL')
  const [simulatingIndex, setSimulatingIndex] = useState<number | null>(0)

  const topologies = [
    {
      id: 'linear_pipeline',
      cat: 'DATA & PIPELINES',
      name: 'Linear Pipeline',
      desc: 'Sequential stage progression. Data payload enters, transforms, and surfaces value.',
      stages: ['Kafka Stream', 'Flink Window', 'Snowflake Storage', 'Grafana Surface'],
      color: '#4CB8C4',
      badge: '01 // SEQUENTIAL',
    },
    {
      id: 'hub_spoke',
      cat: 'LOGISTICS & GRID',
      name: 'Hub & Spoke Network',
      desc: 'Central orchestration hub radiating communication outward to worker nodes.',
      stages: ['ESP32 Fleet', 'MQTT Broker', 'Live Telemetry', 'Database Store'],
      color: '#A67C3D',
      badge: '02 // ORCHESTRATION',
    },
    {
      id: 'warehouse_grid',
      cat: 'LOGISTICS & GRID',
      name: 'Warehouse Spatial Grid',
      desc: 'Physical spatial movement across a mapped floor layout — zone to zone.',
      stages: ['Zone A Access', 'AGV Pick', 'QA Inspection', 'Dispatch Bay'],
      color: '#6E8B5C',
      badge: '03 // SPATIAL GRID',
    },
    {
      id: 'branching',
      cat: 'SECURITY & BRANCHING',
      name: 'Branching Flow',
      desc: 'Conditional evaluation branches execution path based on risk criteria.',
      stages: ['User Prompt', 'Moderation Gate', 'GPU Cluster', 'Sanitized Response'],
      color: '#C9D6E3',
      badge: '04 // CONDITIONAL',
    },
  ]

  const filtered = selectedCat === 'ALL'
    ? topologies
    : topologies.filter(t => t.cat === selectedCat)

  return (
    <div style={{
      position:      'absolute',
      inset:         0,
      display:       'flex',
      alignItems:    'center',
      justifyContent:'center',
      padding:       '1.5rem',
      opacity:       visible ? 1 : 0,
      transform:     visible ? 'scale(1) translateY(0)' : 'scale(0.96) translateY(24px)',
      transition:    'opacity 800ms cubic-bezier(0.16,1,0.3,1), transform 800ms cubic-bezier(0.16,1,0.3,1)',
      pointerEvents: visible ? 'auto' : 'none',
      zIndex:        30,
    }}>
      <div style={{
        width:         'min(94vw, 980px)',
        maxHeight:     '85vh',
        background:    'rgba(6, 14, 24, 0.94)',
        border:        '1px solid rgba(166, 124, 61, 0.45)',
        borderRadius:  14,
        boxShadow:     '0 24px 90px rgba(0,0,0,0.85), 0 0 2px rgba(166,124,61,0.4)',
        backdropFilter:'blur(20px)',
        overflowY:     'auto',
        padding:       '2rem',
        // 3D Spatial Mouse Tilt
        transform:     `perspective(1000px) rotateX(${pointer.rotateX * 0.2}deg) rotateY(${pointer.rotateY * 0.2}deg) translate3d(${pointer.px * 0.1}px, ${pointer.py * 0.1}px, 0)`,
        transition:    'transform 140ms cubic-bezier(0.16,1,0.3,1)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.6rem', color: '#A67C3D', letterSpacing: '0.2em', textTransform: 'uppercase' }}>
              CHAPTER 05 // PRODUCT TOPOLOGIES & EXAMPLES SHOWCASE
            </span>
            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 'clamp(1.3rem, 2.5vw, 1.8rem)', fontWeight: 800, color: '#F4F2EC', margin: '4px 0 0 0' }}>
              Parametric 3D Topologies & Real-World Flow Examples.
            </h2>
          </div>
          <button
            onClick={() => navigate('/templates')}
            style={{
              background:    '#A67C3D',
              border:        'none',
              borderRadius:  4,
              padding:       '0.5rem 1.25rem',
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.62rem',
              color:         '#060E18',
              fontWeight:    700,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              cursor:        'pointer',
            }}
          >
            Full Gallery →
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          {['ALL', 'DATA & PIPELINES', 'LOGISTICS & GRID', 'SECURITY & BRANCHING'].map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              style={{
                background:    selectedCat === cat ? '#A67C3D' : 'rgba(14,34,56,0.6)',
                border:        `1px solid ${selectedCat === cat ? '#A67C3D' : 'rgba(48,70,92,0.6)'}`,
                color:         selectedCat === cat ? '#060E18' : '#C9D6E3',
                fontFamily:    "'JetBrains Mono', monospace",
                fontSize:      '0.58rem',
                padding:       '0.35rem 0.85rem',
                borderRadius:  4,
                fontWeight:    selectedCat === cat ? 700 : 500,
                cursor:        'pointer',
                letterSpacing: '0.12em',
                transition:    'all 200ms',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid of Topologies */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
          {filtered.map((t, idx) => {
            const isSimulating = simulatingIndex === idx
            return (
              <div
                key={t.id}
                style={{
                  background:   'rgba(9, 21, 37, 0.85)',
                  border:       `1px solid ${isSimulating ? t.color : 'rgba(48,70,92,0.6)'}`,
                  borderRadius: 8,
                  padding:      '1.25rem',
                  display:      'flex',
                  flexDirection:'column',
                  justifyContent:'space-between',
                  transition:   'all 300ms',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.55rem', color: t.color, fontWeight: 700 }}>{t.badge}</span>
                    <button
                      onClick={() => setSimulatingIndex(isSimulating ? null : idx)}
                      style={{
                        background:   'transparent',
                        border:       'none',
                        fontFamily:   "'JetBrains Mono', monospace",
                        fontSize:     '0.55rem',
                        color:        t.color,
                        cursor:       'pointer',
                        textDecoration:'underline',
                      }}
                    >
                      {isSimulating ? '[STOP]' : '[RUN FLOW]'}
                    </button>
                  </div>

                  <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.1rem', fontWeight: 700, color: '#F4F2EC', marginBottom: '0.35rem' }}>
                    {t.name}
                  </h3>
                  <p style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.75rem', color: 'rgba(201,214,227,0.7)', lineHeight: 1.5, marginBottom: '1rem' }}>
                    {t.desc}
                  </p>

                  {/* Stage Sequence Inspector */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '1.25rem' }}>
                    {t.stages.map((st, i) => (
                      <div
                        key={st}
                        style={{
                          display:       'flex',
                          alignItems:    'center',
                          justifyContent:'space-between',
                          background:    isSimulating ? `${t.color}15` : 'rgba(14,34,56,0.6)',
                          border:        `1px solid ${isSimulating ? t.color : 'rgba(48,70,92,0.4)'}`,
                          borderRadius:  4,
                          padding:       '0.3rem 0.6rem',
                          fontFamily:    "'JetBrains Mono', monospace",
                          fontSize:      '0.6rem',
                          color:         isSimulating ? t.color : '#C9D6E3',
                        }}
                      >
                        <span>0{i + 1} // {st}</span>
                        <span style={{ fontSize: '0.55rem', opacity: 0.6 }}>OK</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => navigate(`/register?template=${t.id}`)}
                  style={{
                    width:        '100%',
                    background:   'transparent',
                    border:       `1px solid ${t.color}`,
                    borderRadius: 4,
                    padding:      '0.5rem',
                    fontFamily:   "'JetBrains Mono', monospace",
                    fontSize:     '0.6rem',
                    color:        '#F4F2EC',
                    fontWeight:   700,
                    letterSpacing:'0.12em',
                    textTransform:'uppercase',
                    cursor:       'pointer',
                    transition:   'all 200ms',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = t.color; e.currentTarget.style.color = '#060E18' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#F4F2EC' }}
                >
                  Instantiate Template →
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── PRICING OVERLAY ───────────────────────────────────────────
function PricingOverlay({ progress, navigate, pointer }: { progress: number; navigate: any; pointer: any }) {
  const visible = progress > 0.88
  const plans = [
    { name: 'BUILDER', price: '₹0', sub: 'FREE FOREVER', cta: 'GET STARTED', featured: false },
    { name: 'PRO ARCHITECT', price: '₹1,999', sub: 'PER MONTH', cta: 'START 14-DAY TRIAL', featured: true },
    { name: 'ENTERPRISE', price: 'CUSTOM', sub: 'CUSTOM SLA & DEPLOYMENT', cta: 'CONTACT ARCHITECTS', featured: false },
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
        // 3D Spatial Mouse Tilt
        transform:      `perspective(1000px) rotateX(${pointer.rotateX * 0.25}deg) rotateY(${pointer.rotateY * 0.25}deg) translate3d(${pointer.px * 0.15}px, ${pointer.py * 0.15}px, 0)`,
        transition:     'transform 140ms cubic-bezier(0.16,1,0.3,1)',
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
              borderRadius:  8,
            }}
          >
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

            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.55rem',
              letterSpacing: '0.28em',
              color:         'rgba(201,214,227,0.45)',
              marginBottom:  '0.75rem',
              textTransform: 'uppercase',
            }}>{plan.name}</p>

            <h3 style={{
              fontFamily:    "'Space Grotesk', system-ui, sans-serif",
              fontSize:      '2.2rem',
              fontWeight:    800,
              color:         '#F4F2EC',
              lineHeight:    1,
              marginBottom:  '0.25rem',
            }}>{plan.price}</h3>

            <p style={{
              fontFamily:    "'JetBrains Mono', monospace",
              fontSize:      '0.5rem',
              color:         'rgba(201,214,227,0.4)',
              marginBottom:  '1.5rem',
              letterSpacing: '0.12em',
            }}>{plan.sub}</p>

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
    </div>
  )
}

// ════════════════════════════════════════════════════════════════
// MAIN HUD
// ════════════════════════════════════════════════════════════════
export default function EngineHUD() {
  const progress = useScrollProgress()
  const navigate = useNavigate()
  const pointer = useSpatialPointer(1.0)
  const ch = currentChapter(progress)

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
        <CoordReadout progress={progress} pointer={pointer} />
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
          // 3D Mouse Tilt
          transform:     `perspective(1000px) rotateX(${pointer.rotateX * 0.3}deg) rotateY(${pointer.rotateY * 0.3}deg) translate3d(${pointer.px * 0.2}px, ${pointer.py * 0.2}px, 0)`,
          transition:    'transform 140ms cubic-bezier(0.16,1,0.3,1)',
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

      {/* ── STORY PANELS — the Sazabi-style product walkthrough with 3D Spatial Tilt */}
      <StoryDescribe visible={ch.id === 'story-describe'} pointer={pointer} />
      <StoryGenerate visible={ch.id === 'story-generate'} pointer={pointer} />
      <StoryPublish  visible={ch.id === 'story-publish'}  pointer={pointer} />
      <StoryViewer   visible={ch.id === 'story-viewer'}   pointer={pointer} />

      {/* ── DETAILED PRODUCT TOPOLOGY TEMPLATES & EXAMPLES SHOWCASE */}
      <ProductTemplatesSection visible={ch.id === 'product-templates'} pointer={pointer} navigate={navigate} />

      {/* ── PRICING OVERLAY */}
      <PricingOverlay progress={progress} navigate={navigate} pointer={pointer} />
    </div>
  )
}
