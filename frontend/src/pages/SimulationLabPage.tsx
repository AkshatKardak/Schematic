import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Gauge,
  CheckCircle2,
  AlertOctagon,
  RefreshCw,
  Terminal,
  Code2,
  FileJson,
  Layers,
  Zap,
  ShieldAlert,
  Sliders,
  Accessibility,
} from 'lucide-react'
import ProjectWorkspaceLayout from '../components/ProjectWorkspaceLayout'
import { useScenesForProject, useSimulation, useRunSimulation, useSimulationEvents, useSimulationResults } from '../lib/hooks'
import { useSimulationStore } from '../stores/simulationStore'
import { useProjectStore } from '../stores/projectStore'
import { type SimulationCondition, type SimulationResult } from '../lib/systemModel'
import { runResilienceSimulation } from '../lib/simulationEngine'
import type { SimulationEvent } from '../lib/types'

const SIMULATION_CONDITIONS: { id: SimulationCondition; label: string; category: 'technical' | 'accessibility'; icon: any }[] = [
  { id: 'slow-network', label: 'Slow Network (3G / 2400ms)', category: 'technical', icon: Sliders },
  { id: 'offline', label: 'Offline Mode (PWA Buffer)', category: 'technical', icon: AlertOctagon },
  { id: 'api-timeout', label: 'Gateway Timeout (504)', category: 'technical', icon: Zap },
  { id: 'database-failure', label: 'Primary DB Outage (Read Replica)', category: 'technical', icon: ShieldAlert },
  { id: 'third-party-failure', label: 'Vendor Webhook Downtime (503)', category: 'technical', icon: AlertOctagon },
  { id: 'rate-limited', label: 'Rate Limiting (429 Backoff)', category: 'technical', icon: Gauge },
  { id: 'keyboard-only', label: 'Keyboard-Only Navigation', category: 'accessibility', icon: Accessibility },
  { id: 'screen-reader', label: 'Screen Reader ARIA Live', category: 'accessibility', icon: Accessibility },
  { id: 'reduced-motion', label: 'Reduced Motion Preference', category: 'accessibility', icon: Accessibility },
]

export default function SimulationLabPage() {
  const { id } = useParams<{ id: string }>()
  const projectId = id || '1'

  const { systemModel } = useProjectStore()
  const [selectedCondition, setSelectedCondition] = useState<SimulationCondition>('slow-network')
  const [simResult, setSimResult] = useState<SimulationResult | null>(null)

  const { data: scenes = [] } = useScenesForProject(projectId)
  const currentScene = scenes[0]
  const sceneId = currentScene?.id || ''

  const { data: simDef } = useSimulation(sceneId)
  const simId = simDef?.id || ''

  const runMutation = useRunSimulation(simId)
  const { data: events = [] } = useSimulationEvents(simId)
  const { data: simRun } = useSimulationResults(simId)

  const {
    currentStepIndex,
    isPlaying,
    speed,
    activeInspectorTab,
    setCurrentStepIndex,
    setIsPlaying,
    setSpeed,
    setActiveInspectorTab,
    play,
    pause,
    stepForward,
    stepBackward,
    reset,
  } = useSimulationStore()

  // Run resilience simulation whenever condition changes
  useEffect(() => {
    const res = runResilienceSimulation(systemModel, 'scen-low-stock', selectedCondition)
    setSimResult(res)
  }, [systemModel, selectedCondition])

  // Playback timer ticker
  useEffect(() => {
    let interval: any = null
    if (isPlaying && events.length > 0) {
      interval = setInterval(() => {
        stepForward()
      }, 1000 / speed)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isPlaying, events, speed, stepForward])

  const currentEvent = events[currentStepIndex] || events[0]

  const handleRunNewSimulation = () => {
    if (simId) {
      runMutation.mutate(undefined, {
        onSuccess: () => {
          reset()
          play()
        },
      })
    } else {
      const res = runResilienceSimulation(systemModel, 'scen-low-stock', selectedCondition)
      setSimResult(res)
    }
  }

  return (
    <ProjectWorkspaceLayout activeTab="simulate">
      <div className="p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header Title Banner */}
        <div className="flex items-center justify-between bg-gradient-to-r from-cyan-900/30 via-slate-900/40 to-blue-900/30 p-5 rounded-2xl border border-cyan-500/20 shadow-xl">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-cyan-400" />
              <h1 className="text-xl font-bold text-white">Resilience & Accessibility Simulation Lab</h1>
              <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                Deterministic Engine
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl">
              Subject your living system to simulated failures (slow networks, outages, timeouts) and accessibility modes (screen readers, reduced motion) with explainable transcripts and automated recovery guidance.
            </p>
          </div>

          <button
            onClick={handleRunNewSimulation}
            disabled={runMutation.isPending}
            className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs rounded-xl shadow-lg transition flex items-center space-x-2 disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            <span>{runMutation.isPending ? 'Executing Flow...' : 'Run Simulation'}</span>
          </button>
        </div>

        {/* Condition Selector Tabs */}
        <div className="bg-[#091B2E] border border-slate-800 p-3 rounded-xl space-y-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-slate-400 font-bold block">
            SELECT SIMULATION ENVIRONMENT & FAILURE CONDITION
          </span>
          <div className="flex flex-wrap gap-2">
            {SIMULATION_CONDITIONS.map((cond) => {
              const Icon = cond.icon
              const isSelected = selectedCondition === cond.id
              return (
                <button
                  key={cond.id}
                  type="button"
                  onClick={() => setSelectedCondition(cond.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition flex items-center space-x-1.5 ${
                    isSelected
                      ? cond.category === 'accessibility'
                        ? 'bg-purple-600 text-white font-bold shadow'
                        : 'bg-cyan-500 text-slate-950 font-bold shadow'
                      : 'bg-[#050E18] text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cond.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Playback Control Bar */}
        <div className="bg-[#091B2E] border border-slate-800 p-3 rounded-xl flex items-center justify-between shadow-lg">
          <div className="flex items-center space-x-2">
            <button
              onClick={reset}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              title="Reset Timeline"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={stepBackward}
              disabled={currentStepIndex === 0}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition disabled:opacity-40"
              title="Step Backward"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={isPlaying ? pause : play}
              className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-md transition"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
            </button>
            <button
              onClick={stepForward}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              title="Step Forward"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Timeline Progress Step Indicator */}
          <div className="flex-1 mx-8 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>
                Condition: <strong className="text-cyan-400 font-mono uppercase">{selectedCondition}</strong>
              </span>
              <span>
                Broken: {simResult?.brokenSteps.length || 0} · Degraded: {simResult?.degradedSteps.length || 0}
              </span>
              <span>Deterministic Outcome</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden flex">
              {(simResult?.timelineTranscript || []).map((t, idx) => {
                const isPassed = t.status === 'success'
                const isDegraded = t.status === 'degraded'
                return (
                  <div
                    key={idx}
                    style={{ width: `${100 / (simResult?.timelineTranscript.length || 1)}%` }}
                    className={`h-full border-r border-slate-900 ${
                      isPassed ? 'bg-emerald-500' : isDegraded ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                  />
                )
              })}
            </div>
          </div>

          {/* Playback Speed Selector */}
          <div className="flex items-center space-x-1.5 bg-[#050E18] p-1 rounded-lg border border-slate-800 text-xs">
            <Gauge className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
            {[0.5, 1.0, 2.0, 4.0].map((spd) => (
              <button
                key={spd}
                onClick={() => setSpeed(spd)}
                className={`px-2 py-0.5 rounded font-mono font-medium transition ${
                  speed === spd ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30' : 'text-slate-400 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Main Split Body: Simulation Stage Canvas & Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Simulation Step Timeline */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 min-h-[460px]">
              <h2 className="text-sm font-semibold text-white mb-4 flex items-center space-x-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>Simulation Execution Transcript</span>
              </h2>

              <div className="space-y-3">
                {(simResult?.timelineTranscript || []).map((t, idx) => {
                  return (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl border transition flex items-center justify-between ${
                        t.status === 'failed'
                          ? 'bg-rose-500/10 border-rose-500/30'
                          : t.status === 'degraded'
                          ? 'bg-amber-500/10 border-amber-500/30'
                          : 'bg-[#050E18] border-slate-800'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center ${
                            t.status === 'failed'
                              ? 'bg-rose-500 text-white'
                              : t.status === 'degraded'
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-emerald-500 text-slate-950'
                          }`}
                        >
                          {t.stepIndex}
                        </span>
                        <div>
                          <div className="text-xs font-semibold text-slate-200 flex items-center space-x-2">
                            <span>{t.label}</span>
                            <span
                              className={`px-2 py-0.2 text-[9px] uppercase font-bold rounded ${
                                t.status === 'success'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : t.status === 'failed'
                                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}
                            >
                              {t.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{t.details}</div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Recommendations & Findings */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 min-h-[460px] flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white mb-3 flex items-center space-x-2 border-b border-slate-800 pb-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Resilience Findings & Actions</span>
                </h3>

                <div className="space-y-3">
                  {simResult?.recommendations.map((rec, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-[#050E18] rounded-lg border border-cyan-500/20 text-xs text-slate-300 space-y-1"
                    >
                      <span className="font-mono text-[10px] uppercase text-cyan-400 font-bold block">
                        Action #{idx + 1}
                      </span>
                      <p className="leading-relaxed">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <div className="text-[11px] font-mono text-slate-400">
                  Resilience Score under {selectedCondition}:{' '}
                  <strong className="text-cyan-400">
                    {simResult?.brokenSteps.length === 0 ? '100% Pass' : `${Math.round(100 - (simResult?.brokenSteps.length || 0) * 25)}% Degraded`}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProjectWorkspaceLayout>
  )
}
