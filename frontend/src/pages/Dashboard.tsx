import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { api } from '../lib/api'
import { useAuthStore } from '../stores/authStore'
import type { Project } from '../lib/types'
import InlinePulse from '../components/Spinner'

export default function Dashboard() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)

  const {
    data: projects = [],
    isLoading,
    isError,
  } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await api.get<Project[]>('/projects')
      return response.data
    },
  })

  const createProject = useMutation({
    mutationFn: async () => {
      const response = await api.post<Project>('/projects', {
        name: 'Untitled Project',
        description: '',
      })

      return response.data
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      navigate(`/projects/${project.id}/edit`)
    },
  })

  const handleSignOut = () => {
    clearAuth()
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-blueprint-paper">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-steel-border bg-blueprint-paper px-8 py-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-display text-lg font-semibold"
        >
          <span className="text-brass">SCH</span>
          <span className="text-graphite-text">EMATIC</span>
        </button>

        <div className="flex items-center gap-4">
          <span className="font-mono text-xs uppercase tracking-widest text-graphite-muted">
            {user?.name ?? user?.email ?? 'User'}
          </span>

          <button
            type="button"
            onClick={handleSignOut}
            className="font-mono text-xs uppercase tracking-widest text-graphite-muted transition-colors hover:text-oxide-red"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-8 py-12">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-graphite-text">
            Projects
          </h1>

          <button
            type="button"
            onClick={() => createProject.mutate()}
            disabled={createProject.isPending}
            className="rounded bg-brass px-5 py-2 font-mono text-xs uppercase tracking-widest text-blueprint-ink transition-colors hover:bg-polished-brass disabled:opacity-50"
          >
            {createProject.isPending ? 'Creating…' : '+ New Project'}
          </button>
        </div>

        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="rounded-lg border border-steel-border bg-white p-5"
              >
                <InlinePulse rows={3} />
              </div>
            ))}
          </div>
        )}

        {!isLoading && isError && (
          <div className="rounded-lg border border-oxide-red/30 bg-oxide-red/5 p-6">
            <p className="font-mono text-xs uppercase tracking-widest text-oxide-red">
              Failed to load projects.
            </p>
            <p className="mt-2 font-body text-sm text-graphite-muted">
              Check that the API server is running and try refreshing the page.
            </p>
          </div>
        )}

        {!isLoading && !isError && projects.length === 0 && (
          <div className="flex flex-col items-center py-24 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-steel-border">
              <span className="font-mono text-xs text-graphite-muted">□</span>
            </div>

            <h3 className="mb-2 font-display text-lg font-semibold text-graphite-text">
              No projects yet
            </h3>

            <p className="mb-6 max-w-xs font-body text-sm text-graphite-muted">
              Create your first project to start building a product explainer.
            </p>

            <button
              type="button"
              onClick={() => createProject.mutate()}
              disabled={createProject.isPending}
              className="rounded bg-brass px-5 py-2 font-mono text-xs uppercase tracking-widest text-blueprint-ink transition-colors hover:bg-polished-brass disabled:opacity-50"
            >
              {createProject.isPending ? 'Creating…' : 'Create First Project'}
            </button>
          </div>
        )}

        {!isLoading && !isError && projects.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => navigate(`/projects/${project.id}/edit`)}
                className="group rounded-lg border border-steel-border bg-white p-5 text-left transition-colors hover:border-brass"
              >
                <div className="mb-4 flex h-24 w-full items-center justify-center rounded bg-blueprint-ink">
                  <div className="flex items-center gap-2">
                    {[0, 1, 2, 3].map((item) => (
                      <div key={item} className="flex items-center gap-2">
                        <div className="h-2.5 w-2.5 rotate-45 border border-chalk-line" />
                        {item < 3 && <div className="h-px w-3 bg-brass" />}
                      </div>
                    ))}
                  </div>
                </div>

                <h3 className="mb-1 truncate font-display text-sm font-semibold text-graphite-text transition-colors group-hover:text-brass">
                  {project.name}
                </h3>

                <p className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted">
                  Updated{' '}
                  {format(new Date(project.updated_at), 'MMM d, yyyy')}
                </p>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}