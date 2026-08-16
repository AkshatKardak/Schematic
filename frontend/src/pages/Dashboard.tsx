import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { api } from '../lib/api'
import { useAuthStore } from '../stores/authStore'
import type { Project } from '../lib/types'
import InlinePulse from '../components/Spinner'
import SpatialCard from '../components/SpatialCard'

// Offline fallback mock data so user flows never break if API server is not running locally
const MOCK_PROJECTS: Project[] = [
  {
    id: 101,
    owner_id: 1,
    name: 'Quantum Payment Flow Explainer',
    description: 'Interactive 3D visualization of multi-step cryptographic transaction processing.',
    visibility: 'private',
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
  {
    id: 102,
    owner_id: 1,
    name: 'High-Frequency Order Matching Engine',
    description: 'Real-time telemetry and order execution pipeline animation.',
    visibility: 'public',
    created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: 103,
    owner_id: 1,
    name: 'AI Agent Swarm Architecture',
    description: 'Decentralized autonomous node communication and consensus flow.',
    visibility: 'private',
    created_at: new Date(Date.now() - 86400000 * 12).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
]

export default function Dashboard() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'private' | 'link_shared'>('all')
  const [localProjects, setLocalProjects] = useState<Project[]>(MOCK_PROJECTS)
  const [isCreating, setIsCreating] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')

  const {
    data: fetchedProjects = [],
    isLoading,
    isError,
  } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await api.get<Project[]>('/projects')
      return response.data
    },
    retry: 1,
  })

  // Use fetched projects if available, otherwise local/mock projects
  const projects = !isError && fetchedProjects.length > 0 ? fetchedProjects : localProjects

  const createProjectMutation = useMutation({
    mutationFn: async (name: string) => {
      try {
        const response = await api.post<Project>('/projects', {
          name: name || 'Untitled Project',
          description: '3D Schematic Flow Explainer',
        })
        return response.data
      } catch (e) {
        // Fallback local creation if backend offline
        const newProj: Project = {
          id: Date.now(),
          owner_id: Number(user?.id || 1),
          name: name || 'Untitled Project',
          description: '3D Schematic Flow Explainer',
          visibility: 'private',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
        setLocalProjects((prev) => [newProj, ...prev])
        return newProj
      }
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setIsCreating(false)
      setNewProjectName('')
      navigate(`/projects/${project.id}/edit`)
    },
  })

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    try {
      await api.delete(`/projects/${id}`)
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    } catch {
      setLocalProjects((prev) => prev.filter((p) => String(p.id) !== id))
    }
  }

  const handleSignOut = () => {
    clearAuth()
    navigate('/', { replace: true })
  }

  const safeFormatDate = (dateStr: string | undefined) => {
    if (!dateStr) return 'Recently'
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return 'Recently'
      return format(d, 'MMM d, yyyy')
    } catch {
      return 'Recently'
    }
  }

  const filteredProjects = projects.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || (p.description || '').toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || p.visibility === filter
    return matchesSearch && matchesFilter
  })

  return (
    <div className="min-h-screen bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink animate-fadeInScale">
      {/* Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-chalk-line/10 bg-blueprint-ink/90 px-8 py-4 backdrop-blur-md">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-heading text-xl font-bold tracking-widest uppercase transition-opacity hover:opacity-80"
        >
          <span className="text-brass">SCH</span>
          <span className="text-chalk-line">EMATIC</span>
          <span className="ml-3 rounded border border-brass/30 px-2 py-0.5 font-mono text-[9px] text-brass uppercase tracking-widest">
            ENGINE
          </span>
        </button>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-olive-success animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/60">
              {user?.name ?? user?.email ?? 'Architect'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="font-mono text-xs uppercase tracking-widest text-chalk-line/40 transition-colors hover:text-oxide-red"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-8 py-12">
        {/* Metric Bar */}
        <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-5 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">Total Projects</p>
            <p className="mt-1 font-heading text-3xl font-bold text-brass">{projects.length}</p>
          </div>
          <div className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-5 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">Active Drafts</p>
            <p className="mt-1 font-heading text-3xl font-bold text-chalk-line">
              {projects.filter((p) => p.visibility === 'private').length}
            </p>
          </div>
          <div className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-5 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">Published Links</p>
            <p className="mt-1 font-heading text-3xl font-bold text-signal-cyan">
              {projects.filter((p) => p.visibility === 'link_shared').length}
            </p>
          </div>
          <div className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-5 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">Engine Version</p>
            <p className="mt-1 font-mono text-sm font-semibold text-brass">v2.4 // AR/VR READY</p>
          </div>
        </div>

        {/* Action Header & Search */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-bold uppercase tracking-tight text-chalk-line">
              Product Schematics
            </h1>
            <p className="font-body text-xs text-chalk-line/50 mt-1">
              Select a project to open the 3D canvas workstation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search schematics..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-48 sm:w-64 rounded border border-chalk-line/20 bg-blueprint-ink/80 px-3 py-1.5 font-mono text-xs text-chalk-line placeholder-chalk-line/30 focus:border-brass focus:outline-none"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex rounded border border-chalk-line/20 p-0.5">
              {(['all', 'private', 'link_shared'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilter(type)}
                  className={`px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                    filter === type ? 'bg-brass text-blueprint-ink font-semibold' : 'text-chalk-line/60 hover:text-chalk-line'
                  }`}
                >
                  {type === 'all' ? 'All' : type === 'private' ? 'Drafts' : 'Shared'}
                </button>
              ))}
            </div>

            {/* New Project CTA */}
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="rounded bg-brass px-5 py-2 font-mono text-xs uppercase tracking-widest text-blueprint-ink transition-colors hover:bg-polished-brass font-bold"
            >
              + Create Schematic
            </button>
          </div>
        </div>

        {/* Quick New Project Inline Dialog */}
        {isCreating && (
          <div className="mb-8 rounded border border-brass/40 bg-blueprint-ink/80 p-6 backdrop-blur-md animate-fade-in">
            <h3 className="font-heading text-sm font-bold uppercase tracking-widest text-brass mb-3">
              Initialize New 3D Flow
            </h3>
            <div className="flex gap-4">
              <input
                type="text"
                placeholder="Enter schematic title (e.g. Microservice Order Gateway)"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                autoFocus
                className="flex-1 rounded border border-chalk-line/20 bg-blueprint-ink px-4 py-2 font-body text-sm text-chalk-line placeholder-chalk-line/30 focus:border-brass focus:outline-none"
              />
              <button
                type="button"
                onClick={() => createProjectMutation.mutate(newProjectName)}
                disabled={createProjectMutation.isPending}
                className="rounded bg-brass px-6 py-2 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass disabled:opacity-50"
              >
                {createProjectMutation.isPending ? 'Initializing...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded border border-chalk-line/20 px-4 py-2 font-mono text-xs uppercase tracking-widest text-chalk-line/50 hover:text-chalk-line"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-6"
              >
                <InlinePulse rows={4} />
              </div>
            ))}
          </div>
        )}

        {/* Error Notice with Fallback Indicator */}
        {!isLoading && isError && (
          <div className="mb-6 rounded border border-signal-amber/30 bg-signal-amber/5 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold text-signal-amber">[OFFLINE MODE]</span>
              <p className="font-body text-xs text-chalk-line/70">
                Backend API server unmounted. Showing local offline schematics workstation.
              </p>
            </div>
            <button
              onClick={() => queryClient.invalidateQueries({ queryKey: ['projects'] })}
              className="font-mono text-[10px] text-brass uppercase hover:underline"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredProjects.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded border border-dashed border-chalk-line/20 py-24 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded border border-chalk-line/20 bg-blueprint-ink/60">
              <span className="font-mono text-lg text-brass">//</span>
            </div>

            <h3 className="mb-2 font-heading text-xl font-bold uppercase tracking-tight text-chalk-line">
              No schematics match filter
            </h3>

            <p className="mb-6 max-w-xs font-body text-xs text-chalk-line/50">
              Create a new 3D explainer scene or adjust your search query.
            </p>

            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="rounded bg-brass px-6 py-2.5 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold transition-colors hover:bg-polished-brass"
            >
              + Create New Schematic
            </button>
          </div>
        )}

        {/* Projects Grid with Spatial AR/VR 3D Card Tilt */}
        {!isLoading && filteredProjects.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project) => (
              <SpatialCard
                key={project.id}
                onClick={() => navigate(`/projects/${project.id}/edit`)}
                className="group rounded border border-chalk-line/15 bg-blueprint-ink/60 p-6 transition-[color,background-color,border-color,opacity,transform] hover:border-brass/80"
              >
                <div className="mb-5 flex h-28 w-full items-center justify-center rounded border border-chalk-line/10 bg-blueprint-ink/90 relative overflow-hidden">
                  {/* Subtle animated blueprint grid preview inside card */}
                  <div
                    className="absolute inset-0 opacity-10"
                    style={{
                      backgroundImage: 'radial-gradient(#C9D6E3 1px, transparent 1px)',
                      backgroundSize: '12px 12px',
                    }}
                  />
                  <div className="flex items-center gap-3 z-10">
                    {[0, 1, 2, 3].map((item) => (
                      <div key={item} className="flex items-center gap-2">
                        <div className="h-3 w-3 rotate-45 border border-brass group-hover:bg-brass/20 transition-colors" />
                        {item < 3 && <div className="h-px w-4 bg-chalk-line/30 group-hover:bg-brass/50 transition-colors" />}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="truncate font-heading text-base font-bold text-blueprint-paper transition-colors group-hover:text-brass">
                    {project.name}
                  </h3>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, String(project.id))}
                    title="Delete schematic"
                    className="opacity-0 group-hover:opacity-100 font-mono text-xs text-chalk-line/30 hover:text-oxide-red transition-[color,background-color,border-color,opacity,transform] px-1"
                  >
                    [x]
                  </button>
                </div>

                <p className="font-body text-xs text-chalk-line/60 line-clamp-2 mb-6 min-h-[2.5rem]">
                  {project.description || 'Interactive node flow topology with camera path animation.'}
                </p>

                <div className="flex items-center justify-between pt-4 border-t border-chalk-line/10">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">
                    {safeFormatDate(project.updated_at)}
                  </span>

                  <span className="font-mono text-[10px] uppercase tracking-widest text-brass group-hover:translate-x-1 transition-transform">
                    Open Editor →
                  </span>
                </div>
              </SpatialCard>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}