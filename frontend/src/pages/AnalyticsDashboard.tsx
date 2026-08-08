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
    queryFn: async () => {
      const res = await api.get(`/scenes/${id}/analytics`)
      return res.data
    },
    enabled: !!id,
  })

  const views = data?.view_count ?? data?.total_views ?? 0
  const completionRate = data?.scroll_completion_rate ?? 0
  const dropoffList = data?.per_stage_dropoff ?? data?.stage_dropoff ?? []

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
                <p className="font-display text-3xl font-bold text-graphite-text">{views.toLocaleString()}</p>
              </div>
              <div className="border border-steel-border rounded-lg p-5 bg-white">
                <p className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted mb-2">Scroll Completion</p>
                <p className="font-display text-3xl font-bold"
                  style={{ color: completionRate > 0.5 ? '#6E8B5C' : '#B55239' }}
                >
                  {(completionRate * 100).toFixed(1)}%
                </p>
              </div>
              <div className="border border-steel-border rounded-lg p-5 bg-white">
                <p className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted mb-2">Stages</p>
                <p className="font-display text-3xl font-bold text-graphite-text">{dropoffList.length}</p>
              </div>
            </div>

            {/* Drop-off funnel */}
            <div className="border border-steel-border rounded-lg p-6 bg-white mb-8">
              <p className="font-mono text-xs uppercase tracking-widest text-graphite-muted mb-6">Stage Drop-off Funnel</p>
              <div className="space-y-3">
                {dropoffList.map((s: any, i: number) => {
                  const maxReached = (dropoffList[0]?.reached ?? dropoffList[0]?.reach_count ?? 1)
                  const reachedVal = s.reached ?? s.reach_count ?? 0
                  const pct = maxReached > 0 ? (reachedVal / maxReached) * 100 : 0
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
                          {reachedVal.toLocaleString()} ({pct.toFixed(0)}%)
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

            {/* Spatial Scroll Heatmap */}
            <div className="border border-steel-border rounded-lg p-6 bg-blueprint-paper/40">
              <div className="flex items-center justify-between mb-4">
                <p className="font-mono text-xs uppercase tracking-widest text-graphite-muted">Interactive Spatial Scroll Heatmap</p>
                <div className="flex items-center gap-3 font-mono text-[10px]">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-olive-success inline-block"></span> High (&gt;75%)</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-brass inline-block"></span> Medium (40-75%)</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-oxide-red inline-block"></span> Drop-off (&lt;40%)</span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {dropoffList.map((s: any, i: number) => {
                  const maxReached = (dropoffList[0]?.reached ?? dropoffList[0]?.reach_count ?? 1)
                  const reachedVal = s.reached ?? s.reach_count ?? 0
                  const pct = maxReached > 0 ? (reachedVal / maxReached) * 100 : 0
                  let heatBg = 'bg-olive-success/15 border-olive-success text-olive-success'
                  if (pct < 40) heatBg = 'bg-oxide-red/15 border-oxide-red text-oxide-red'
                  else if (pct < 75) heatBg = 'bg-brass/15 border-brass text-brass'

                  return (
                    <div
                      key={i}
                      className={`p-4 rounded-lg border flex flex-col justify-between h-28 relative overflow-hidden ${heatBg}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase font-bold tracking-widest">
                          Stage {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="font-mono text-xs font-extrabold">{pct.toFixed(0)}%</span>
                      </div>
                      <div className="mt-2">
                        <p className="font-body text-xs text-graphite-text font-semibold">Stage Flow {i + 1}</p>
                        <p className="font-mono text-[10px] text-graphite-muted">{reachedVal} viewers</p>
                      </div>
                      <div
                        className="absolute bottom-0 left-0 right-0 h-1.5"
                        style={{
                          backgroundColor: pct < 40 ? '#B55239' : pct < 75 ? '#A67C3D' : '#6E8B5C',
                          opacity: 0.8
                        }}
                      />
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
