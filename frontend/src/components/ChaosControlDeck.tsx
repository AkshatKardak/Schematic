import React, { useState, useMemo } from 'react'

export interface ChaosState {
  trafficRps: number       // 100 to 10000
  injectedLatencyMs: number // 0 to 2500
  nodeFailed: boolean
}

interface ChaosControlDeckProps {
  state?: ChaosState
  onChange?: (state: ChaosState) => void
  compact?: boolean
  className?: string
}

export default function ChaosControlDeck({
  state: externalState,
  onChange: externalOnChange,
  compact = false,
  className = '',
}: ChaosControlDeckProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [internalState, setInternalState] = useState<ChaosState>({
    trafficRps: 1250,
    injectedLatencyMs: 15,
    nodeFailed: false,
  })

  const state = externalState ?? internalState
  const updateState = (partial: Partial<ChaosState>) => {
    const updated = { ...state, ...partial }
    if (externalOnChange) {
      externalOnChange(updated)
    } else {
      setInternalState(updated)
    }
  }

  // Derived telemetry metrics
  const { p99Latency, errorRate, circuitBreakerStatus, dlqBacklog, healthTone } = useMemo(() => {
    const isSurge = state.trafficRps > 5500
    const isHeavySurge = state.trafficRps > 8500
    const isHighLatency = state.injectedLatencyMs > 600

    let p99 = Math.round(state.injectedLatencyMs + (state.trafficRps / 1000) * 8 + (state.nodeFailed ? 450 : 0))
    let errRate = 0.01 + (state.trafficRps > 5000 ? ((state.trafficRps - 5000) / 5000) * 8.5 : 0)
    if (state.nodeFailed) errRate += 14.2
    if (state.injectedLatencyMs > 1000) errRate += 6.4

    let cbStatus: 'CLOSED (NORMAL)' | 'HALF-OPEN' | 'TRIPPED (ISOLATED)' = 'CLOSED (NORMAL)'
    if (state.nodeFailed || (isHeavySurge && isHighLatency)) {
      cbStatus = 'TRIPPED (ISOLATED)'
    } else if (isSurge || isHighLatency) {
      cbStatus = 'HALF-OPEN'
    }

    let dlq = 0
    if (cbStatus === 'TRIPPED (ISOLATED)') {
      dlq = Math.round(state.trafficRps * 0.35)
    } else if (cbStatus === 'HALF-OPEN') {
      dlq = Math.round(state.trafficRps * 0.08)
    }

    let tone: 'success' | 'warning' | 'danger' = 'success'
    if (cbStatus === 'TRIPPED (ISOLATED)' || state.nodeFailed || errRate > 10) {
      tone = 'danger'
    } else if (cbStatus === 'HALF-OPEN' || isSurge || isHighLatency) {
      tone = 'warning'
    }

    return {
      p99Latency: p99,
      errorRate: Math.min(errRate, 99.9).toFixed(2),
      circuitBreakerStatus: cbStatus,
      dlqBacklog: dlq,
      healthTone: tone,
    }
  }, [state])

  const toneBorder =
    healthTone === 'danger'
      ? 'border-oxide-red/60 shadow-[0_0_30px_rgba(217,65,93,0.3)]'
      : healthTone === 'warning'
      ? 'border-polished-brass/60 shadow-[0_0_25px_rgba(201,154,82,0.25)]'
      : 'border-signal-cyan/40 shadow-[0_0_20px_rgba(76,184,196,0.15)]'

  const toneText =
    healthTone === 'danger'
      ? 'text-oxide-red'
      : healthTone === 'warning'
      ? 'text-polished-brass'
      : 'text-signal-cyan'

  const toneBg =
    healthTone === 'danger'
      ? 'bg-oxide-red'
      : healthTone === 'warning'
      ? 'bg-polished-brass'
      : 'bg-signal-cyan'

  return (
    <div
      className={`rounded-lg border bg-blueprint-ink/95 p-4 sm:p-5 transition-all duration-300 text-left font-mono ${toneBorder} ${className}`}
    >
      {/* Header Deck Title */}
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className={`h-2.5 w-2.5 rounded-full ${toneBg} ${healthTone !== 'success' ? 'animate-ping' : 'animate-pulse'}`} />
          <span className="font-mono text-xs uppercase tracking-widest text-chalk-line font-bold">
            CHAOS & TRAFFIC SIMULATION DECK
          </span>
        </div>
        <button
          type="button"
          onClick={() => updateState({ trafficRps: 1250, injectedLatencyMs: 15, nodeFailed: false })}
          className="font-mono text-[10px] uppercase tracking-wider text-chalk-line/60 hover:text-chalk-line transition-colors px-2 py-0.5 rounded border border-chalk-line/20 hover:border-chalk-line/40"
        >
          Reset Baseline
        </button>
      </div>

      {/* Sliders Grid */}
      <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} mb-4`}>
        {/* Slider 1: Traffic Surge */}
        <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-chalk-line/70 uppercase text-[10px] tracking-wider">Traffic Surge Load</span>
            <span className="font-bold text-signal-cyan">{state.trafficRps.toLocaleString()} req/s</span>
          </div>
          <input
            type="range"
            min={100}
            max={10000}
            step={100}
            value={state.trafficRps}
            onChange={(e) => updateState({ trafficRps: Number(e.target.value) })}
            className="w-full h-1.5 bg-chalk-line/20 rounded-lg appearance-none cursor-pointer accent-[#4CB8C4]"
          />
          <div className="flex justify-between text-[9px] text-chalk-line/40 mt-1">
            <span>100 req/s (Idle)</span>
            <span>5k (Peak)</span>
            <span>10k req/s (Surge)</span>
          </div>
        </div>

        {/* Slider 2: Latency Injection */}
        <div className="rounded border border-chalk-line/10 bg-blueprint-ink/60 p-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-chalk-line/70 uppercase text-[10px] tracking-wider">Injected Latency</span>
            <span className={`font-bold ${state.injectedLatencyMs > 400 ? 'text-polished-brass' : 'text-signal-cyan'}`}>
              {state.injectedLatencyMs} ms
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={2500}
            step={25}
            value={state.injectedLatencyMs}
            onChange={(e) => updateState({ injectedLatencyMs: Number(e.target.value) })}
            className="w-full h-1.5 bg-chalk-line/20 rounded-lg appearance-none cursor-pointer accent-[#C99A52]"
          />
          <div className="flex justify-between text-[9px] text-chalk-line/40 mt-1">
            <span>0 ms (Native)</span>
            <span>500 ms</span>
            <span>2500 ms (Degraded)</span>
          </div>
        </div>
      </div>

      {/* Chaos Actions & Fault Injection */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded border border-chalk-line/10 bg-blueprint-ink/80 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-chalk-line font-medium">Inject Ingress Node Failure:</span>
          <span className="text-[10px] text-chalk-line/50">(Simulated failure — estimated impact)</span>
        </div>
        <button
          type="button"
          onClick={() => updateState({ nodeFailed: !state.nodeFailed })}
          className={`px-3 py-1 rounded font-mono text-[11px] uppercase tracking-wider font-bold transition-all ${
            state.nodeFailed
              ? 'bg-oxide-red text-blueprint-paper shadow-[0_0_15px_rgba(217,65,93,0.6)]'
              : 'border border-chalk-line/30 text-chalk-line hover:border-oxide-red hover:text-oxide-red'
          }`}
        >
          {state.nodeFailed ? '⚡ NODE CRASHED (KILL ACTIVE)' : '⚡ INJECT NODE KILL'}
        </button>
      </div>

      {/* Real-time Health Readouts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-chalk-line/10">
        <div className="p-2 rounded bg-blueprint-ink/60 border border-chalk-line/10">
          <p className="text-[9px] text-chalk-line/50 uppercase tracking-widest">
            {showAdvanced ? 'p99 Latency' : 'Response Time'}
          </p>
          <p className={`text-sm font-bold mt-0.5 ${toneText}`}>{p99Latency} ms</p>
        </div>
        <div className="p-2 rounded bg-blueprint-ink/60 border border-chalk-line/10">
          <p className="text-[9px] text-chalk-line/50 uppercase tracking-widest">Failed Requests</p>
          <p className={`text-sm font-bold mt-0.5 ${Number(errorRate) > 5 ? 'text-oxide-red' : 'text-signal-cyan'}`}>
            {errorRate}%
          </p>
        </div>
        <div className="p-2 rounded bg-blueprint-ink/60 border border-chalk-line/10">
          <p className="text-[9px] text-chalk-line/50 uppercase tracking-widest">
            {showAdvanced ? 'Circuit Breaker' : 'Backup Switch'}
          </p>
          <p className={`text-[10px] font-bold mt-1 truncate ${toneText}`}>{circuitBreakerStatus}</p>
        </div>
        <div className="p-2 rounded bg-blueprint-ink/60 border border-chalk-line/10">
          <p className="text-[9px] text-chalk-line/50 uppercase tracking-widest">
            {showAdvanced ? 'DLQ Backlog' : 'Queued Retries'}
          </p>
          <p className={`text-sm font-bold mt-0.5 ${dlqBacklog > 0 ? 'text-polished-brass' : 'text-chalk-line/60'}`}>
            {dlqBacklog.toLocaleString()} msg/s
          </p>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="text-[10px] text-chalk-line/60 hover:text-chalk-line underline underline-offset-2"
        >
          {showAdvanced ? 'Plain view' : 'Advanced terms'}
        </button>
      </div>
      {showAdvanced && (
        <p className="mt-1.5 text-[10px] text-chalk-line/60 leading-snug">
          p99 latency: slowest 1% of requests · Circuit breaker: automatic shutoff when a part fails · DLQ: saved queue for retries.
        </p>
      )}
    </div>
  )
}
