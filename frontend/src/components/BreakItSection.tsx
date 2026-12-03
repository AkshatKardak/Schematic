import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useUIStore } from '../stores/uiStore'

interface BreakTarget {
  id: string
  nodeIdx: number
  name: string
  affectedCount: number
  backupName: string
  plainImpact: string
  technicalDetail: string
}

const BREAK_TARGETS: readonly BreakTarget[] = [
  {
    id: 'payments',
    nodeIdx: 2,
    name: 'Payment Service',
    affectedCount: 4,
    backupName: 'Secondary Payment Processor',
    plainImpact: 'If the payments service stops, 4 other services stop working until backup routing kicks in.',
    technicalDetail: 'Redundant worker reroutes queued requests within 2s with zero lost orders (retry queue active).',
  },
  {
    id: 'auth',
    nodeIdx: 1,
    name: 'Login Gateway',
    affectedCount: 6,
    backupName: 'Standby Session Gate',
    plainImpact: 'If the login gateway stops, 6 connected parts cannot verify visitors.',
    technicalDetail: 'Cached session tokens keep existing active users online while standby gateway warms up.',
  },
  {
    id: 'database',
    nodeIdx: 6,
    name: 'Orders Database',
    affectedCount: 3,
    backupName: 'Read-Write Replica',
    plainImpact: 'If the main database stops, 3 connected steps wait while a healthy copy promotes itself.',
    technicalDetail: 'Primary copy switches over cleanly; read traffic continues uninterrupted.',
  },
]

export default function BreakItSection() {
  const breakItNodeIdx = useUIStore((s) => s.breakItNodeIdx)
  const setBreakItNodeIdx = useUIStore((s) => s.setBreakItNodeIdx)
  const [simulatedOutage, setSimulatedOutage] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const selectedTarget =
    BREAK_TARGETS.find((t) => t.nodeIdx === breakItNodeIdx) ?? BREAK_TARGETS[0]

  return (
    <section
      id="break-it"
      aria-label="Break it and see what happens"
      className="relative z-20 py-24 md:py-32 px-6 md:px-12 bg-transparent border-t border-chalk-line/15 text-blueprint-paper"
    >
      <span className="sr-only">
        Failure simulation scene: test what happens when one part stops and watch backup routes recover.
      </span>

      <div className="max-w-7xl mx-auto">
        {/* Header Panel */}
        <div className="mb-10 rounded-sm bg-blueprint-ink/75 backdrop-blur-md border border-chalk-line/15 p-6 sm:p-8 max-w-2xl">
          <div className="flex items-center gap-4 mb-3">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass font-bold whitespace-nowrap">
              BREAK IT
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
          </div>
          <h2 className="font-heading text-3xl md:text-4xl font-bold uppercase tracking-tight text-chalk-line">
            Break it and see what happens.
          </h2>
          <p className="font-body text-sm text-chalk-line/80 mt-3 leading-relaxed">
            Pick a piece of your system and turn it off. Watch the outage spread across your 3D map, then see how a backup takes over.
          </p>
        </div>

        {/* Interactive Controls Panel */}
        <div className="max-w-2xl rounded-sm border border-chalk-line/20 bg-blueprint-ink/80 backdrop-blur-md p-6 space-y-5 shadow-2xl">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a part to break">
            {BREAK_TARGETS.map((target) => {
              const active = target.id === selectedTarget.id
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => {
                    setBreakItNodeIdx(target.nodeIdx)
                    setSimulatedOutage(true)
                  }}
                  className={`px-3.5 py-2 rounded-sm border font-mono text-xs uppercase tracking-wider transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass ${
                    active
                      ? 'border-brass bg-brass text-blueprint-ink font-bold'
                      : 'border-chalk-line/20 bg-blueprint-ink/60 text-chalk-line/80 hover:border-chalk-line/40 hover:text-white'
                  }`}
                >
                  {target.name}
                </button>
              )
            })}
          </div>

          <div className="rounded-sm border border-chalk-line/15 bg-[#071322]/90 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-chalk-line/70">
                Impact if {selectedTarget.name} stops
              </span>
              <span
                className={`px-2 py-0.5 rounded-sm font-mono text-[10px] font-bold uppercase ${
                  simulatedOutage
                    ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                    : 'bg-signal-cyan/15 text-signal-cyan border border-signal-cyan/30'
                }`}
              >
                {simulatedOutage ? 'Outage Tested · Backup Ready' : 'Running Normally'}
              </span>
            </div>

            <p className="font-body text-sm text-chalk-line leading-relaxed">
              {selectedTarget.plainImpact}
            </p>
            <p className="font-mono text-xs text-signal-cyan">
              Backup path: {selectedTarget.backupName}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSimulatedOutage((v) => !v)}
                className="btn-brass text-xs py-2 px-5"
              >
                {simulatedOutage ? 'Restore service' : 'Break this part'}
              </button>
              <Link
                to="/register"
                className="rounded-sm border border-chalk-line/25 px-4 py-2 font-mono text-xs uppercase tracking-wider text-chalk-line hover:border-brass hover:text-brass transition-colors"
              >
                Try with your own app →
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              className="font-mono text-[11px] uppercase tracking-wider text-chalk-line/60 hover:text-chalk-line underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass"
            >
              {showAdvanced ? 'Hide advanced' : 'Advanced'}
            </button>
          </div>

          {showAdvanced && (
            <div className="rounded-sm border border-chalk-line/15 bg-blueprint-ink/90 p-3 font-mono text-xs text-chalk-line/80 space-y-1">
              <p className="text-brass font-bold uppercase text-[10px]">Advanced Reliability Note</p>
              <p>{selectedTarget.technicalDetail}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
