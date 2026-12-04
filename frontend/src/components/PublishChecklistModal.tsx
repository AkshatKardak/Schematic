import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { PublishChecklist } from '../lib/types'

interface Props {
  isOpen: boolean
  sceneId: string
  onClose: () => void
  onConfirmPublish: () => void
  isPublishing: boolean
}

export default function PublishChecklistModal({
  isOpen,
  sceneId,
  onClose,
  onConfirmPublish,
  isPublishing,
}: Props) {
  const { data: checklist, isLoading } = useQuery<PublishChecklist>({
    queryKey: ['publish-checklist', sceneId],
    queryFn: () => api.get<PublishChecklist>(`/scenes/${sceneId}/publish-checklist`).then((r) => r.data),
    enabled: isOpen && !!sceneId,
  })

  if (!isOpen) return null

  const isReady = checklist?.ready ?? false

  return (
    <div className="fixed inset-0 z-50 bg-blueprint-ink/70 flex items-center justify-center p-4">
      <div className="bg-blueprint-ink border border-chalk-line/25 w-full max-w-[480px] rounded-sm overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-steel-border flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-graphite-text">Publish Readiness Checklist</h3>
          <button onClick={onClose} className="text-graphite-muted hover:text-graphite-text">✕</button>
        </div>

        <div className="p-6 space-y-4">
          {isLoading ? (
            <p className="font-mono text-xs text-graphite-muted">Evaluating readiness checks…</p>
          ) : (
            <>
              <div className="flex items-center justify-between p-3 bg-blueprint-paper/40 rounded border border-steel-border">
                <span className="font-body text-xs text-graphite-muted">Overall Readiness</span>
                <span className={`font-mono text-xs font-bold uppercase px-2 py-0.5 rounded ${
                  isReady ? 'bg-olive-success/20 text-olive-success' : 'bg-oxide-red/20 text-oxide-red'
                }`}>
                  {isReady ? 'READY TO PUBLISH' : 'ACTION REQUIRED'}
                </span>
              </div>

              <div className="space-y-2">
                {checklist?.checks.map((chk: any, idx: number) => (
                  <div
                    key={chk.key || chk.id || idx}
                    className={`p-3 rounded border flex items-start gap-3 ${
                      chk.passed ? 'border-olive-success/30 bg-olive-success/5' : 'border-oxide-red/30 bg-oxide-red/5'
                    }`}
                  >
                    <span className={`font-bold ${chk.passed ? 'text-olive-success' : 'text-oxide-red'}`}>
                      {chk.passed ? '✓' : '✕'}
                    </span>
                    <div className="flex-1">
                      <p className="font-body text-xs font-semibold text-graphite-text">{chk.label}</p>
                      {chk.message && (
                        <p className="font-body text-[11px] text-graphite-muted mt-0.5">{chk.message}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-steel-border bg-blueprint-paper/30 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="font-mono text-xs uppercase px-4 py-2 border border-steel-border rounded text-graphite-muted hover:text-graphite-text"
          >
            Cancel
          </button>
          <button
            onClick={onConfirmPublish}
            disabled={!isReady || isPublishing}
            className="font-mono text-xs uppercase tracking-widest px-5 py-2 bg-brass hover:bg-polished-brass disabled:opacity-40 text-blueprint-ink rounded font-semibold transition-colors"
          >
            {isPublishing ? 'Publishing…' : 'Publish Scene'}
          </button>
        </div>
      </div>
    </div>
  )
}
