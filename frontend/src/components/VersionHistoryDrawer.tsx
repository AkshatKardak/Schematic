import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { SceneVersion, VersionDiff } from '../lib/types'

interface Props {
  isOpen: boolean
  sceneId: string
  onClose: () => void
}

export default function VersionHistoryDrawer({ isOpen, sceneId, onClose }: Props) {
  const qc = useQueryClient()
  const [selectedVerId, setSelectedVerId] = useState<string | null>(null)

  const { data: versions, isLoading } = useQuery<SceneVersion[]>({
    queryKey: ['scene-versions', sceneId],
    queryFn: () => api.get<SceneVersion[]>(`/scenes/${sceneId}/versions`).then((r) => r.data),
    enabled: isOpen && !!sceneId,
  })

  const { data: diffData } = useQuery<{ version: SceneVersion; diff_from_current: VersionDiff }>({
    queryKey: ['scene-version-diff', sceneId, selectedVerId],
    queryFn: () =>
      api.get<{ version: SceneVersion; diff_from_current: VersionDiff }>(
        `/scenes/${sceneId}/versions/${selectedVerId}`
      ).then((r) => r.data),
    enabled: isOpen && !!selectedVerId,
  })

  const rollback = useMutation({
    mutationFn: (vId: string) => api.post(`/scenes/${sceneId}/versions/${vId}/rollback`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['scene', sceneId] })
      qc.invalidateQueries({ queryKey: ['scene-versions', sceneId] })
      setSelectedVerId(null)
      onClose()
    },
  })

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-blueprint-ink/70 flex justify-end">
      <div className="w-full max-w-md bg-white border-l border-steel-border h-full flex flex-col shadow-2xl">
        <div className="p-4 border-b border-steel-border flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-graphite-text">Version History</h3>
            <p className="font-body text-xs text-graphite-muted">Review snapshots & rollback if needed.</p>
          </div>
          <button onClick={onClose} className="text-graphite-muted hover:text-graphite-text">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <p className="font-mono text-xs text-graphite-muted">Loading snapshots…</p>
          ) : versions?.length === 0 ? (
            <p className="font-mono text-xs text-graphite-muted">No published snapshots recorded yet.</p>
          ) : (
            versions?.map((v) => (
              <div
                key={v.id}
                onClick={() => setSelectedVerId(v.id)}
                className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                  selectedVerId === v.id ? 'border-brass bg-brass/5' : 'border-steel-border hover:border-chalk-line'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-bold text-graphite-text">
                    v{v.version_number}
                  </span>
                  <span className="font-mono text-[10px] text-graphite-muted">
                    {new Date(v.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="font-body text-xs text-graphite-muted">{v.change_summary}</p>
              </div>
            ))
          )}

          {diffData && (
            <div className="mt-6 border-t border-steel-border pt-4 space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-widest text-graphite-text">
                Diff: v{diffData.version.version_number} vs Current Draft
              </h4>

              <div className="space-y-2 text-xs font-mono bg-[#050E18] p-3 rounded border border-slate-800 text-slate-200">
                {diffData.diff_from_current.stage_changes?.map((ch: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-1 border-b border-slate-800/60 text-[11px]">
                    <span className="font-semibold">{ch.title}</span>
                    <span className={`px-1.5 py-0.2 uppercase font-bold rounded text-[9px] ${
                      ch.change_type === 'added' ? 'bg-emerald-500/20 text-emerald-300' : ch.change_type === 'removed' ? 'bg-rose-500/20 text-rose-300' : 'bg-cyan-500/20 text-cyan-300'
                    }`}>{ch.change_type}</span>
                  </div>
                ))}
                {(!diffData.diff_from_current.stage_changes || diffData.diff_from_current.stage_changes.length === 0) && (
                  <p className="text-slate-400">Identical configuration</p>
                )}
              </div>

              <button
                onClick={() => rollback.mutate(diffData.version.id)}
                disabled={rollback.isPending}
                className="w-full font-mono text-xs uppercase tracking-widest py-2 bg-oxide-red/10 hover:bg-oxide-red/20 border border-oxide-red/30 text-oxide-red rounded transition-colors font-semibold"
              >
                {rollback.isPending ? 'Restoring…' : `Rollback to v${diffData.version.version_number}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
