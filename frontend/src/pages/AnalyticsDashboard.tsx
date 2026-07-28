import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { AnalyticsSummary } from '../lib/types'
import InlinePulse from '../components/Spinner'

export default function AnalyticsDashboard() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data, isLoading } = useQuery<AnalyticsSummary>({
    queryKey: ['analytics', id],
    queryFn: () => api.get(`/scenes/${id}/analytics`),
    enabled: !!id,
  })

  return (
    <div className="min-h-screen bg-blueprint-paper">
      <header className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 border-b border-steel-border bg-blueprint-paper">
        <button onClick={() => navigate('/dashboard')} className="font-display text-base font-semibold">
          <span className="text-brass">SCH</span><span className="text-graphite-text">EMATIC</span>
        </button>
        <p className="font-mono text-xs uppercase tracking-widest text-graphite-muted">Analytics</p>
      </header>

      <main className="max-w-4xl mx-auto px-8 py-12">
        <h1 className="font-display text-2xl font-bold text-graphite-text uppercase tracking-tight mb-8">Scene Analytics</h1>

        {isLoading ? (
          <InlinePulse rows={6} />
        ) : !data ? (
          <p className="font-body text-sm text-graphite-muted">No analytics data yet. Share your scene to start collecting data.</p>
        ) : (
          <>
            {/* KPI row */}
            <div className="grid sm:grid-cols-3 gap-4 mb-12">
              <div className="border border-steel-border rounded-lg p-5 bg-white">
                <p className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted mb-2">Total Views</p>
                <p className="font-display text-3xl font-bold text-graphite-text">{data.view_count.toLocaleString()}</p>
              </div>
              <div className="border border-steel-border rounded-lg p-5 bg-white">
                <p className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted mb-2">Scroll Completion</p>
                <p className="font-display text-3xl font-bold"
                  style={{ color: data.scroll_complete_rate > 0.5 ? '#6E8B5C' : '#B55239' }}
                >
                  {(data.scroll_complete_rate * 100).toFixed(1)}%
                </p>
              </div>
              <div className="border border-steel-border rounded-lg p-5 bg-white">
                <p className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted mb-2">Stages</p>
                <p className="font-display text-3xl font-bold text-graphite-text">{data.per_stage_dropoff.length}</p>
              </div>
            </div>

            {/* Drop-off funnel */}
            <div className="border border-steel-border rounded-lg p-6 bg-white">
              <p className="font-mono text-xs uppercase tracking-widest text-graphite-muted mb-6">Stage Drop-off Funnel</p>
              <div className="space-y-3">
                {data.per_stage_dropoff.map((s, i) => {
                  const maxReached = data.per_stage_dropoff[0]?.reached ?? 1
                  const pct = maxReached > 0 ? (s.reached / maxReached) * 100 : 0
                  const isLow = pct < 40
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted">
                          Stage {String(i + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="font-mono text-[10px] uppercase tracking-widest"
                          style={{ color: isLow ? '#B55239' : '#6E8B5C' }}
                        >
                          {s.reached.toLocaleString()} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-steel-border/20 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isLow ? '#B55239' : '#6E8B5C',
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
