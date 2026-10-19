import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import useReducedMotion from '../hooks/useReducedMotion'

interface SceneBuilderPreviewProps {
  className?: string
  stageCount?: number
}

interface CADStage {
  id: string
  num: string
  title: string
  type: string
  latency: string
  status: 'optimal' | 'alert' | 'idle'
}

const DEFAULT_STAGES: CADStage[] = [
  { id: 'stage-1', num: '01', title: 'API Gateway Ingress', type: 'Gateway', latency: '4ms', status: 'optimal' },
  { id: 'stage-2', num: '02', title: 'JWT & Rate Limit Sentry', type: 'Security', latency: '2ms', status: 'optimal' },
  { id: 'stage-3', num: '03', title: 'Kafka Message Broker', type: 'Queue', latency: '18ms', status: 'optimal' },
  { id: 'stage-4', num: '04', title: 'Distributed State Cluster', type: 'Database', latency: '32ms', status: 'optimal' },
]

export const SceneBuilderPreview: React.FC<SceneBuilderPreviewProps> = ({
  className = '',
}) => {
  const [activeStageId, setActiveStageId] = useState('stage-1')
  const [selectedTopology, setSelectedTopology] = useState('linear_pipeline')
  const [isSimulating, setIsSimulating] = useState(true)
  const reducedMotion = useReducedMotion()

  const activeStage = DEFAULT_STAGES.find((s) => s.id === activeStageId) ?? DEFAULT_STAGES[0]

  return (
    <section
      id="scene-builder-preview"
      aria-label="Scene Builder CAD Studio Preview"
      className={`relative z-20 py-24 md:py-32 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/15 text-blueprint-paper ${className}`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Header with consistent section grammar */}
        <div className="mb-12">
          <div className="flex items-center gap-6 mb-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
              SCENE BUILDER STUDIO
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
                A Studio Built for Systems Engineers.
              </h2>
              <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-3 leading-relaxed">
                Stage your architecture visually. Automated Catmull-Rom routing, live chaos injection, and one-box AI generation eliminate manual keyframing.
              </p>
            </div>
            <Link
              to="/register"
              className="btn-brass text-xs py-2.5 px-5 font-bold uppercase tracking-widest shrink-0"
            >
              Launch Studio Sandbox →
            </Link>
          </div>
        </div>

        {/* CAD Studio Interactive Frame */}
        <div
          className="rounded-sm border border-chalk-line/20 bg-blueprint-ink/95 shadow-2xl overflow-hidden"
          data-testid="scene-builder-preview"
        >
          {/* Top Engineering App Bar */}
          <div className="border-b border-chalk-line/15 bg-blueprint-ink/90 px-4 py-2.5 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-signal-cyan animate-pulse" />
              <span className="font-bold text-chalk-line uppercase tracking-wider">
                SCHEMATIC CAD STUDIO // LIVE STAGE VIEW
              </span>
              <span className="hidden sm:inline-block text-chalk-line/40">|</span>
              <span className="hidden sm:inline-block text-brass">TOPOLOGY: {selectedTopology.toUpperCase()}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSimulating((s) => !s)}
                className={`px-2.5 py-0.5 rounded-sm border text-[10px] uppercase tracking-wider transition-colors ${
                  isSimulating
                    ? 'border-brass bg-brass/10 text-brass font-bold'
                    : 'border-chalk-line/20 text-chalk-line/50'
                }`}
              >
                {isSimulating ? 'SIMULATION: ON' : 'SIMULATION: PAUSED'}
              </button>
              <span className="text-[10px] text-olive-success font-semibold px-2 py-0.5 rounded-sm border border-olive-success/30 bg-olive-success/5">
                HEALTH: 98/100
              </span>
            </div>
          </div>

          {/* Main CAD Studio Layout: Left Stages List + Center 3D Viewport */}
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] min-h-[420px]">
            {/* Left: Stage Outliner */}
            <div className="border-r border-chalk-line/10 bg-blueprint-ink/50 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-chalk-line/10 text-[10px] font-mono uppercase text-chalk-line/40">
                  <span>STAGE SEQUENCE</span>
                  <span>LATENCY</span>
                </div>

                <div className="space-y-2">
                  {DEFAULT_STAGES.map((s) => {
                    const isActive = s.id === activeStageId
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveStageId(s.id)}
                        className={`w-full text-left p-3 rounded-sm border transition-all text-xs font-mono ${
                          isActive
                            ? 'border-signal-cyan bg-signal-cyan/10 text-signal-cyan font-bold shadow-sm'
                            : 'border-chalk-line/10 bg-blueprint-ink/40 text-chalk-line/70 hover:border-chalk-line/30'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] uppercase tracking-wider text-brass">
                            {s.num} // {s.type}
                          </span>
                          <span className="text-[10px] text-chalk-line/50">{s.latency}</span>
                        </div>
                        <div className="font-semibold text-chalk-line text-xs truncate">
                          {s.title}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Topology Selector in Outliner */}
              <div className="border-t border-chalk-line/10 pt-3 mt-4 text-[10px] font-mono">
                <span className="text-chalk-line/50 block mb-1.5 uppercase">Topology Curve:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {['linear_pipeline', 'hub_spoke', 'warehouse_grid', 'branching'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSelectedTopology(t)}
                      className={`px-2 py-1 rounded-sm border uppercase text-[9px] transition-colors truncate ${
                        selectedTopology === t
                          ? 'border-brass bg-brass text-blueprint-ink font-bold'
                          : 'border-chalk-line/15 text-chalk-line/60 hover:border-chalk-line/30'
                      }`}
                    >
                      {t.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Center: CAD Viewport */}
            <div className="relative bg-[#06101B] p-6 flex flex-col justify-between overflow-hidden">
              {/* Technical Grid Overlay */}
              <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" aria-hidden="true">
                <defs>
                  <pattern id="cad-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#C9D6E3" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#cad-grid)" />
              </svg>

              {/* Viewport Top HUD Overlay */}
              <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-chalk-line/40">
                <div className="flex items-center gap-3">
                  <span>CAMERA: PERSPECTIVE [60° FOV]</span>
                  <span>·</span>
                  <span>COORDINATES: X: 0.0 Y: 2.5 Z: -8.0</span>
                </div>
                <div className="flex items-center gap-2 text-brass">
                  <span>FOCUS: {activeStage.title}</span>
                </div>
              </div>

              {/* Interactive Vector Flow Rendering */}
              <div className="relative z-10 my-8 flex items-center justify-center">
                <svg viewBox="0 0 540 180" className="w-full max-w-xl h-auto" fill="none" role="img" aria-label="3D CAD Topology Diagram">
                  {/* Conduits */}
                  <line x1="80" y1="90" x2="200" y2="90" stroke="#30465C" strokeWidth="2" strokeDasharray="4 4" />
                  <line x1="200" y1="90" x2="340" y2="90" stroke="#30465C" strokeWidth="2" strokeDasharray="4 4" />
                  <line x1="340" y1="90" x2="460" y2="90" stroke="#30465C" strokeWidth="2" strokeDasharray="4 4" />

                  {/* Highlighted active vector conduit */}
                  {activeStageId === 'stage-1' && (
                    <line x1="80" y1="90" x2="200" y2="90" stroke="#4CB8C4" strokeWidth="2.5" />
                  )}
                  {activeStageId === 'stage-2' && (
                    <line x1="200" y1="90" x2="340" y2="90" stroke="#A67C3D" strokeWidth="2.5" />
                  )}
                  {activeStageId === 'stage-3' && (
                    <line x1="340" y1="90" x2="460" y2="90" stroke="#4CB8C4" strokeWidth="2.5" />
                  )}

                  {/* Nodes */}
                  {[
                    { id: 'stage-1', x: 80, y: 90, label: '01 GATEWAY', color: '#4CB8C4' },
                    { id: 'stage-2', x: 200, y: 90, label: '02 SENTRY', color: '#A67C3D' },
                    { id: 'stage-3', x: 340, y: 90, label: '03 KAFKA', color: '#6E8B5C' },
                    { id: 'stage-4', x: 460, y: 90, label: '04 DATABASE', color: '#C9D6E3' },
                  ].map((n) => {
                    const isSelected = n.id === activeStageId
                    return (
                      <g key={n.id} onClick={() => setActiveStageId(n.id)} className="cursor-pointer">
                        <circle
                          cx={n.x}
                          cy={n.y}
                          r={isSelected ? 16 : 12}
                          fill="#0E2238"
                          stroke={isSelected ? n.color : '#30465C'}
                          strokeWidth={isSelected ? 3 : 1.5}
                          className="transition-all duration-200"
                        />
                        <circle cx={n.x} cy={n.y} r={4} fill={isSelected ? n.color : '#A67C3D'} />
                        <text
                          x={n.x}
                          y={n.y + 28}
                          textAnchor="middle"
                          fill={isSelected ? '#C9D6E3' : 'rgba(201,214,227,0.5)'}
                          fontSize="9"
                          fontFamily="monospace"
                          fontWeight={isSelected ? 'bold' : 'normal'}
                        >
                          {n.label}
                        </text>
                      </g>
                    )
                  })}

                  {/* Flow Packet Animation if simulation active and motion not reduced */}
                  {isSimulating && !reducedMotion && (
                    <circle cx="140" cy="90" r="3" fill="#4CB8C4">
                      <animate attributeName="cx" from="80" to="460" dur="3s" repeatCount="indefinite" />
                    </circle>
                  )}
                </svg>
              </div>

              {/* Viewport Bottom Status Bar */}
              <div className="relative z-10 border-t border-chalk-line/10 pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-mono text-chalk-line/60">
                <div className="flex items-center gap-4">
                  <span>ACTIVE NODE: <strong className="text-brass">{activeStage.title}</strong></span>
                  <span>LATENCY: <strong className="text-signal-cyan">{activeStage.latency}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-chalk-line/40">RENDER TIME: 16.6ms (60 FPS)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default SceneBuilderPreview
