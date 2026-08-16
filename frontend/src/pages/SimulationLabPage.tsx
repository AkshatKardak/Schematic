import React, { useEffect } from 'react'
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
} from 'lucide-react'
import ProjectWorkspaceLayout from '../components/ProjectWorkspaceLayout'
import { useScenesForProject, useSimulation, useRunSimulation, useSimulationEvents, useSimulationResults } from '../lib/hooks'
import { useSimulationStore } from '../stores/simulationStore'
import type { SimulationEvent } from '../lib/types'

export default function SimulationLabPage() {
  const { id } = useParams<{ id: string }>()
  const projectId = id || '1'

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
              <h1 className="text-xl font-bold text-white">Interactive API & System Simulation Lab</h1>
              <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                Deterministic Execution Engine
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Run step-by-step API flow simulations, inspect payload transformations, test retry loops, and debug system error branching safely without arbitrary code execution risks.
            </p>
          </div>

          <button
            onClick={handleRunNewSimulation}
            disabled={runMutation.isPending || !simId}
            className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs rounded-xl shadow-lg transition flex items-center space-x-2 disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            <span>{runMutation.isPending ? 'Executing Flow...' : 'Run New Simulation'}</span>
          </button>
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
              disabled={events.length === 0}
              className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-md transition"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
            </button>
            <button
              onClick={stepForward}
              disabled={events.length === 0 || currentStepIndex === events.length - 1}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition disabled:opacity-40"
              title="Step Forward"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Timeline Progress Step Indicator */}
          <div className="flex-1 mx-8 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>
                Step {events.length > 0 ? currentStepIndex + 1 : 0} of {events.length}
              </span>
              <span>{currentEvent?.action || 'http_request'}</span>
              <span>Total Duration: {simRun?.total_duration_ms || 0} ms</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden flex">
              {events.map((evt: SimulationEvent, idx: number) => {
                const isActive = idx === currentStepIndex
                const isPassed = idx <= currentStepIndex
                return (
                  <div
                    key={idx}
                    onClick={() => setCurrentStepIndex(idx)}
                    style={{ width: `${100 / (events.length || 1)}%` }}
                    className={`h-full cursor-pointer transition-[color,background-color,border-color,opacity,transform] border-r border-slate-900 ${
                      isActive
                        ? 'bg-amber-400 ring-2 ring-amber-400'
                        : isPassed
                        ? evt.status === 'failed'
                          ? 'bg-rose-500'
                          : evt.status === 'retried'
                          ? 'bg-amber-500'
                          : 'bg-cyan-500'
                        : 'bg-slate-800'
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
          {/* Left Column: Visual Stage Execution Flow */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 min-h-[460px]">
              <h2 className="text-sm font-semibold text-white mb-4 flex items-center space-x-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>Simulation Execution Flow</span>
              </h2>

              {events.length === 0 ? (
                <div className="py-24 text-center text-xs text-slate-500">
                  Click "Run New Simulation" above to execute stage steps and inspect live system flows.
                </div>
              ) : (
                <div className="space-y-3">
                  {events.map((evt: SimulationEvent, idx: number) => {
                    const isActive = idx === currentStepIndex
                    return (
                      <div
                        key={idx}
                        onClick={() => setCurrentStepIndex(idx)}
                        className={`p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                          isActive
                            ? 'bg-cyan-500/10 border-cyan-500/40 ring-1 ring-cyan-500/40 shadow-lg'
                            : 'bg-[#050E18] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <span
                            className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center ${
                              isActive
                                ? 'bg-cyan-400 text-slate-950 shadow-md'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-slate-200 flex items-center space-x-2">
                              <span>Step #{idx + 1}: {evt.action}</span>
                              <span
                                className={`px-2 py-0.2 text-[9px] uppercase font-bold rounded ${
                                  evt.status === 'success'
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : evt.status === 'failed'
                                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                }`}
                              >
                                {evt.status}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Duration: {evt.duration_ms} ms
                            </div>
                          </div>
                        </div>

                        {isActive && (
                          <span className="flex items-center space-x-1 text-xs text-amber-400 font-medium">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                            <span>Active Step</span>
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Step Payload & Response Inspector */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 min-h-[460px] flex flex-col">
              {/* Inspector Header Tabs */}
              <div className="flex items-center space-x-1 border-b border-slate-800 pb-3">
                {[
                  { id: 'payload', label: 'Request Payload', icon: FileJson },
                  { id: 'response', label: 'Mock Response', icon: Code2 },
                  { id: 'logs', label: 'Diagnostics / Logs', icon: Terminal },
                ].map((tab) => {
                  const Icon = tab.icon
                  const selected = activeInspectorTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveInspectorTab(tab.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 ${
                        selected
                          ? 'bg-slate-800 text-cyan-300 font-bold border border-slate-700'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Inspector Code Viewer */}
              <div className="flex-1 mt-3 bg-[#050E18] rounded-lg p-3 border border-slate-800 overflow-auto font-mono text-xs text-cyan-300/90">
                {currentEvent ? (
                  activeInspectorTab === 'payload' ? (
                    <pre>{JSON.stringify(currentEvent.request_payload || {}, null, 2)}</pre>
                  ) : activeInspectorTab === 'response' ? (
                    <pre>{JSON.stringify(currentEvent.response_payload || {}, null, 2)}</pre>
                  ) : (
                    <div className="space-y-1 text-slate-300 font-mono text-[11px]">
                      <div>[INFO] Timestamp: {new Date(currentEvent.timestamp).toISOString()}</div>
                      <div>[INFO] Action: {currentEvent.action}</div>
                      <div>[INFO] Duration: {currentEvent.duration_ms} ms</div>
                      <div>[INFO] Status: {currentEvent.status}</div>
                      {currentEvent.error_message && (
                        <div className="text-rose-400">[ERROR] {currentEvent.error_message}</div>
                      )}
                    </div>
                  )
                ) : (
                  <div className="py-20 text-center text-slate-600 font-sans text-xs">
                    No active simulation step selected.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProjectWorkspaceLayout>
  )
}
