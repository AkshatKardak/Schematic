import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  History,
  GitCompare,
  RotateCcw,
  CheckCircle2,
  Calendar,
  User,
  Layers,
  Plus,
  Minus,
  Edit,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'
import ProjectWorkspaceLayout from '../components/ProjectWorkspaceLayout'
import { useScenesForProject, useSceneVersions, useVersionCompare, useRestoreVersion } from '../lib/hooks'

export default function VersionTimelinePage() {
  const { id } = useParams<{ id: string }>()
  const projectId = id || '1'
  const navigate = useNavigate()

  const { data: scenes = [] } = useScenesForProject(projectId)
  const currentScene = scenes[0]
  const sceneId = currentScene?.id || ''

  const { data: versions = [], isLoading: versionsLoading } = useSceneVersions(sceneId)
  const restoreMutation = useRestoreVersion(sceneId)

  const [fromVersionId, setFromVersionId] = useState<string>('')
  const [toVersionId, setToVersionId] = useState<string>('')

  const activeFromId = fromVersionId || (versions.length > 1 ? versions[1].id : versions[0]?.id || '')
  const activeToId = toVersionId || (versions.length > 0 ? versions[0].id : '')

  const { data: diffData } = useVersionCompare(activeFromId, activeToId)

  const handleRestore = (versionId: string) => {
    restoreMutation.mutate(versionId, {
      onSuccess: () => {
        navigate(`/projects/${projectId}/builder`)
      },
    })
  }

  return (
    <ProjectWorkspaceLayout activeTab="versions">
      <div className="p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header Title Banner */}
        <div className="flex items-center justify-between bg-gradient-to-r from-amber-900/20 via-slate-900/40 to-cyan-900/20 p-5 rounded-2xl border border-amber-500/20 shadow-xl">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <History className="w-5 h-5 text-amber-400" />
              <h1 className="text-xl font-bold text-white">Time-Travel & Version History</h1>
              <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Immutable Snapshots
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Inspect version timelines, perform side-by-side visual diffing, and perform non-destructive draft restorations without losing historical context.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Timeline List */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 space-y-4">
              <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Version Timeline ({versions.length})</span>
              </h2>

              {versionsLoading ? (
                <div className="py-12 text-center text-xs text-slate-400">Loading version snapshots...</div>
              ) : versions.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">No version snapshots created yet.</div>
              ) : (
                <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-slate-800">
                  {versions.map((ver: any) => {
                    const isCurrent = ver.version_number === currentScene?.version_number
                    return (
                      <div
                        key={ver.id}
                        className={`relative pl-8 p-3 rounded-lg border transition ${
                          isCurrent
                            ? 'bg-amber-500/10 border-amber-500/30'
                            : 'bg-[#050E18] border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div
                          className={`absolute left-2 top-4 w-3 h-3 rounded-full border-2 ${
                            isCurrent ? 'bg-amber-400 border-amber-500' : 'bg-slate-700 border-slate-600'
                          }`}
                        />

                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-bold text-white">v{ver.version_number}</span>
                            {ver.is_published && (
                              <span className="px-1.5 py-0.2 text-[9px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
                                Published
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => handleRestore(ver.id)}
                            disabled={restoreMutation.isPending}
                            className="px-2 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700/60 transition flex items-center space-x-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restore Draft</span>
                          </button>
                        </div>

                        <div className="text-xs text-slate-300 mt-1 font-medium">{ver.change_summary || 'Manual snapshot created'}</div>

                        <div className="flex items-center space-x-3 text-[10px] text-slate-400 mt-2">
                          <span className="flex items-center space-x-1">
                            <User className="w-3 h-3" />
                            <span>User #{ver.created_by_user_id}</span>
                          </span>
                          <span>{new Date(ver.created_at).toLocaleString()}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Visual Diff Inspector */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
                  <GitCompare className="w-4 h-4 text-cyan-400" />
                  <span>Side-by-Side Version Diff</span>
                </h2>
              </div>

              {/* Version Selector Dropdowns */}
              <div className="grid grid-cols-2 gap-4 bg-[#050E18] p-3 rounded-lg border border-slate-800">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Base Version (From)</label>
                  <select
                    value={activeFromId}
                    onChange={(e) => setFromVersionId(e.target.value)}
                    className="w-full bg-[#091B2E] text-slate-200 text-xs p-2 rounded border border-slate-800 focus:outline-none"
                  >
                    {versions.map((v: any) => (
                      <option key={v.id} value={v.id}>
                        v{v.version_number} — {new Date(v.created_at).toLocaleTimeString()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Target Version (To)</label>
                  <select
                    value={activeToId}
                    onChange={(e) => setToVersionId(e.target.value)}
                    className="w-full bg-[#091B2E] text-slate-200 text-xs p-2 rounded border border-slate-800 focus:outline-none"
                  >
                    {versions.map((v: any) => (
                      <option key={v.id} value={v.id}>
                        v{v.version_number} — {new Date(v.created_at).toLocaleTimeString()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Diff Summary Stats */}
              {diffData ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-lg text-center">
                      <div className="text-lg font-bold text-emerald-400">+{diffData.diff_summary?.stages_added || 0}</div>
                      <div className="text-[10px] text-emerald-300/80 font-medium uppercase tracking-wider">Stages Added</div>
                    </div>
                    <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-lg text-center">
                      <div className="text-lg font-bold text-rose-400">-{diffData.diff_summary?.stages_removed || 0}</div>
                      <div className="text-[10px] text-rose-300/80 font-medium uppercase tracking-wider">Stages Removed</div>
                    </div>
                    <div className="bg-cyan-500/10 border border-cyan-500/20 p-3 rounded-lg text-center">
                      <div className="text-lg font-bold text-cyan-400">~{diffData.diff_summary?.stages_modified || 0}</div>
                      <div className="text-[10px] text-cyan-300/80 font-medium uppercase tracking-wider">Stages Modified</div>
                    </div>
                  </div>

                  {/* Stage Changes Breakdown */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Detailed Stage Modifications</div>
                    {diffData.stage_changes?.length === 0 ? (
                      <div className="p-4 bg-[#050E18] rounded-lg border border-slate-800 text-center text-xs text-slate-500">
                        No structural stage differences detected between these two versions.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                        {diffData.stage_changes?.map((change: any, idx: number) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-lg border text-xs space-y-1 ${
                              change.change_type === 'added'
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                                : change.change_type === 'removed'
                                ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                                : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300'
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span className="flex items-center space-x-1.5">
                                {change.change_type === 'added' ? (
                                  <Plus className="w-3.5 h-3.5" />
                                ) : change.change_type === 'removed' ? (
                                  <Minus className="w-3.5 h-3.5" />
                                ) : (
                                  <Edit className="w-3.5 h-3.5" />
                                )}
                                <span>{change.title}</span>
                              </span>
                              <span className="uppercase text-[9px] px-1.5 py-0.5 rounded bg-slate-900/60 font-bold">
                                {change.change_type}
                              </span>
                            </div>
                            {change.details && <div className="text-[11px] opacity-80 pl-5">{change.details}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center text-xs text-slate-500">Select base and target versions to inspect diff.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProjectWorkspaceLayout>
  )
}
