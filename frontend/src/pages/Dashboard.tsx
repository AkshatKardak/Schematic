import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useAuthStore } from '../stores/authStore'
import type { Project } from '../lib/types'
import { format } from 'date-fns'
import InlinePulse from '../components/Spinner'

export default function Dashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const qc = useQueryClient()

  const { data: projects, isLoading } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects'),
  })

  const createProject = useMutation({
    mutationFn: () =>
      api.post<Project>('/projects', { name: 'Untitled Project', description: '' }),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      navigate(`/projects/${p.id}/edit`)
    },
  })

  return (
    <div className="min-h-screen bg-blueprint-paper">
      {/* Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 border-b border-steel-border bg-blueprint-paper">
        <button onClick={() => navigate('/')} className="font-display text-lg font-semibold">
          <span className="text-brass">SCH</span><span className="text-graphite-text">EMATIC</span>
        </button>
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-graphite-muted uppercase tracking-widest">{user?.name}</span>
          <button
            onClick={() => { logout(); navigate('/') }}
            className="font-mono text-xs uppercase tracking-widest text-graphite-muted hover:text-oxide-red transition-colors"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-8 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-2xl font-bold text-graphite-text uppercase tracking-tight">Projects</h1>
          <button
            onClick={() => createProject.mutate()}
            disabled={createProject.isPending}
            className="font-mono text-xs uppercase tracking-widest px-5 py-2 bg-brass hover:bg-polished-brass disabled:opacity-50 text-blueprint-ink rounded transition-colors"
          >
            {createProject.isPending ? 'Creating…' : '+ New Project'}
          </button>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3].map(i => (
              <div key={i} className="border border-steel-border rounded-lg p-5 bg-white">
                <InlinePulse rows={3} />
              </div>
            ))}
          </div>
        ) : !projects?.length ? (
          <div className="flex flex-col items-center text-center py-24">
            <div className="w-12 h-12 border border-steel-border rounded-lg mb-4 flex items-center justify-center">
              <span className="font-mono text-xs text-graphite-muted">□</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-graphite-text mb-2">No projects yet</h3>
            <p className="font-body text-sm text-graphite-muted max-w-xs mb-6">
              Create your first project to start building a product explainer.
            </p>
            <button
              onClick={() => createProject.mutate()}
              className="font-mono text-xs uppercase tracking-widest px-5 py-2 bg-brass hover:bg-polished-brass text-blueprint-ink rounded transition-colors"
            >
              Create First Project
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map(p => (
              <div
                key={p.id}
                onClick={() => navigate(`/projects/${p.id}/edit`)}
                className="border border-steel-border rounded-lg p-5 bg-white hover:border-brass cursor-pointer transition-colors group"
              >
                {/* Static schematic thumbnail */}
                <div className="w-full h-24 bg-blueprint-ink rounded mb-4 flex items-center justify-center">
                  <div className="flex gap-2 items-center">
                    {[0,1,2,3].map(i => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 border border-chalk-line rotate-45" />
                        {i < 3 && <div className="w-3 h-px bg-brass" />}
                      </div>
                    ))}
                  </div>
                </div>
                <h3 className="font-display text-sm font-semibold text-graphite-text mb-1 group-hover:text-brass transition-colors truncate">
                  {p.name}
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted">
                  Updated {format(new Date(p.updated_at), 'MMM d, yyyy')}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
