import React from 'react'
import { useParams } from 'react-router-dom'
import {
  BarChart3,
  TrendingDown,
  Users,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  MessageSquare,
  Star,
  Award,
  Sparkles,
} from 'lucide-react'
import ProjectWorkspaceLayout from '../components/ProjectWorkspaceLayout'
import {
  useProjectAnalyticsOverview,
  useProjectAnalyticsFunnel,
  useProjectAnalyticsInsights,
  useProjectAnalyticsFeedback,
} from '../lib/hooks'

export default function AnalyticsDashboard() {
  const { id } = useParams<{ id: string }>()
  const projectId = id || '1'

  const { data: overview } = useProjectAnalyticsOverview(projectId)
  const { data: funnel = [] } = useProjectAnalyticsFunnel(projectId)
  const { data: insights = [] } = useProjectAnalyticsInsights(projectId)
  const { data: feedback = [] } = useProjectAnalyticsFeedback(projectId)

  return (
    <ProjectWorkspaceLayout activeTab="analytics">
      <div className="p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Top Header Banner */}
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-900/30 via-slate-900/40 to-purple-900/20 p-5 rounded-2xl border border-indigo-500/20 shadow-xl">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              <h1 className="text-xl font-bold text-white">Presentation Intelligence & Actionable Analytics</h1>
              <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Viewer Funnels & Recommendations
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Track viewer engagement drop-off funnels, gain AI-driven stage structure recommendations, and analyze viewer feedback ratings.
            </p>
          </div>
        </div>

        {/* Overview KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-[#091B2E] border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
              <span>Total Views</span>
              <Eye className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-bold text-white">{overview?.total_views || 0}</div>
            <div className="text-[10px] text-slate-500">{overview?.unique_viewers || 0} Unique Viewers</div>
          </div>

          <div className="bg-[#091B2E] border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
              <span>Completion Rate</span>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-emerald-400">{overview?.completion_rate || 0}%</div>
            <div className="text-[10px] text-slate-500">Avg Time: {overview?.avg_time_spent_seconds || 0} seconds</div>
          </div>

          <div className="bg-[#091B2E] border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
              <span>Clarity Score</span>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400/20" />
            </div>
            <div className="text-2xl font-bold text-amber-400">{overview?.feedback_score || 0} / 5.0</div>
            <div className="text-[10px] text-slate-500">Based on viewer responses</div>
          </div>

          <div className="bg-[#091B2E] border border-slate-800 p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
              <span>Active Scenes</span>
              <Sparkles className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-2xl font-bold text-white">{overview?.active_scenes_count || 1}</div>
            <div className="text-[10px] text-slate-500">Tracked across all revisions</div>
          </div>
        </div>

        {/* Funnel & AI Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Presentation Drop-Off Funnel */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 space-y-4">
              <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
                <TrendingDown className="w-4 h-4 text-cyan-400" />
                <span>Presentation Drop-Off Funnel</span>
              </h2>

              {funnel.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No viewer funnel data recorded yet. Publish and share your schematic link!
                </div>
              ) : (
                <div className="space-y-3">
                  {funnel.map((item: any, idx: number) => {
                    const isHighDrop = item.dropoff_percentage > 30
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span className="text-slate-200">
                            Stage #{idx + 1}: {item.stage_title}
                          </span>
                          <span className={isHighDrop ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                            {item.viewers_reached} viewers ({item.retention_rate}%)
                          </span>
                        </div>
                        <div className="h-3 w-full bg-[#050E18] rounded-full overflow-hidden p-0.5 border border-slate-800">
                          <div
                            style={{ width: `${item.retention_rate}%` }}
                            className={`h-full rounded-full transition-[color,background-color,border-color,opacity,transform] ${
                              isHighDrop ? 'bg-rose-500' : 'bg-gradient-to-r from-cyan-500 to-emerald-400'
                            }`}
                          />
                        </div>
                        {isHighDrop && (
                          <div className="text-[10px] text-rose-400 flex items-center space-x-1 pl-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>High viewer drop-off: {item.dropoff_percentage}% lost at this stage</span>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: AI-Driven Stage Recommendations */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 space-y-4">
              <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span>Stage Recommendations</span>
              </h2>

              <div className="space-y-3">
                {insights.length === 0 ? (
                  <div className="p-3 bg-[#050E18] rounded-lg border border-slate-800 text-xs text-slate-400 space-y-1">
                    <div className="font-semibold text-amber-300">Default Structure Recommendation</div>
                    <div>Consider adding step-by-step code snippets to your Database stage to improve retention.</div>
                  </div>
                ) : (
                  insights.map((rec: any, idx: number) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border text-xs space-y-1 ${
                        rec.type === 'warning'
                          ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                          : rec.type === 'tip'
                          ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                          : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300'
                      }`}
                    >
                      <div className="font-semibold flex items-center justify-between">
                        <span>{rec.title}</span>
                        <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-900/60">
                          {rec.type}
                        </span>
                      </div>
                      <div className="opacity-90">{rec.description}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Viewer Feedback Section */}
        <div className="bg-[#091B2E] border border-slate-800 rounded-xl p-4 space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <span>Viewer Feedback Responses ({feedback.length})</span>
          </h2>

          {feedback.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No feedback submissions received yet from public viewers.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {feedback.map((fb: any) => (
                <div key={fb.id} className="bg-[#050E18] p-3 rounded-lg border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= fb.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="px-2 py-0.5 text-[10px] rounded font-semibold bg-slate-800 text-slate-300 uppercase">
                      {fb.category}
                    </span>
                  </div>
                  {fb.comment && <div className="text-xs text-slate-200">{fb.comment}</div>}
                  <div className="text-[10px] text-slate-500">{new Date(fb.created_at).toLocaleString()}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ProjectWorkspaceLayout>
  )
}
