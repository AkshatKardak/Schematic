import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { api } from '../lib/api'
import { useAuthStore } from '../stores/authStore'
import { useUIStore } from '../stores/uiStore'
import type { Project } from '../lib/types'
import InlinePulse from '../components/Spinner'
import SpatialCard from '../components/SpatialCard'
import AISceneGeneratorModal from '../components/AISceneGeneratorModal'
import { useSharedCardPreviewRenderer, CardThumbnailPreview } from '../components/SharedCardPreview3D'

const PAGE_SIZE = 20

export default function Dashboard() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)
  const showToast = useUIStore((state) => state.showToast)

  const [rawSearch, setRawSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'private' | 'link_shared'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [isCreating, setIsCreating] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [isAIModalOpen, setIsAIModalOpen] = useState(false)
  const [ideaPrompt, setIdeaPrompt] = useState('')
  const [isGeneratingIdea, setIsGeneratingIdea] = useState(false)
  const [ideaFallbackNotice, setIdeaFallbackNotice] = useState<string | null>(null)
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null)
  const { startHover, stopHover } = useSharedCardPreviewRenderer()
  const expertView = useUIStore((state) => state.expertView)

  const STORY_IDEA_EXAMPLES = [
    {
      label: 'Food delivery',
      prompt: 'How a dinner delivery goes from hungry diner to kitchen to front door',
    },
    {
      label: 'Clinic booking',
      prompt: 'How a neighborhood clinic visit gets booked, reminded, and checked in',
    },
    {
      label: 'Online store',
      prompt: 'How an online store holds stock, charges a card, and ships a box',
    },
    {
      label: 'Online course',
      prompt: 'How a student watches lessons, turns in homework, and earns a certificate',
    },
    {
      label: 'Event tickets',
      prompt: 'How concert tickets sell out fairly without double-booking seats',
    },
  ]

  const handleGenerateFromIdea = async (customPrompt?: string) => {
    const promptText = (customPrompt ?? ideaPrompt).trim()
    if (!promptText || isGeneratingIdea) return
    setIsGeneratingIdea(true)
    setIdeaFallbackNotice(null)
    try {
      const genRes = await api.post('/ai/generate-story', {
        prompt: promptText,
        expert_mode: expertView,
      })
      const payload = genRes.data || {}
      const sceneConfig = payload.scene_config || {}
      if (payload.used_fallback && payload.notice) {
        setIdeaFallbackNotice(payload.notice)
        showToast(payload.notice, 'info')
      }

      const projRes = await api.post<Project>('/projects/', {
        name: sceneConfig.title || promptText.slice(0, 60),
        description: sceneConfig.description || 'Interactive 3D visual story',
      })
      const newProject = projRes.data

      await api.post(`/projects/${newProject.id}/scenes`, {
        title: sceneConfig.title,
        template_type: sceneConfig.narrative_shape === 'hub' ? 'hub_spoke' : 'linear_pipeline',
        config_json: {
          template: sceneConfig.narrative_shape === 'hub' ? 'hub_spoke' : 'linear_pipeline',
          narrative_shape: sceneConfig.narrative_shape || 'journey',
          story: payload.story,
          nodes: sceneConfig.nodes || [],
          edges: sceneConfig.edges || [],
          stages: sceneConfig.stages || [],
          theme: { primary: '#A67C3D', background: '#0E2238' },
        },
      })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      navigate(`/projects/${newProject.id}/edit`)
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'Could not create that story yet'
      showToast(typeof msg === 'string' ? msg : 'Could not create that story yet', 'error')
    } finally {
      setIsGeneratingIdea(false)
    }
  }

  // 300ms Search Debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(rawSearch)
      setCurrentPage(1)
    }, 300)
    return () => clearTimeout(handler)
  }, [rawSearch])

  const {
    data: projects = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await api.get<Project[]>('/projects/')
      return response.data
    },
    retry: 1,
  })


  const createProjectMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await api.post<Project>('/projects/', {
        name: name || 'Untitled Story',
        description: 'Interactive 3D story',
      })
      return response.data
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setIsCreating(false)
      setNewProjectName('')
      navigate(`/projects/${project.id}/edit`)
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail
      const msg = (typeof detail === 'object' && detail?.message) ? detail.message : (detail || err?.message || 'Failed to create project')
      showToast(typeof msg === 'string' ? msg : 'Failed to create project', 'error')
    },
  })

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    try {
      await api.delete(`/projects/${id}`)
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      showToast('Project deleted', 'info')
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'Failed to delete project'
      showToast(typeof msg === 'string' ? msg : 'Failed to delete project', 'error')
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

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (p.description || '').toLowerCase().includes(debouncedSearch.toLowerCase())
      const matchesFilter = filter === 'all' || p.visibility === filter
      return matchesSearch && matchesFilter
    })
  }, [projects, debouncedSearch, filter])

  const totalPages = Math.ceil(filteredProjects.length / PAGE_SIZE) || 1
  const paginatedProjects = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredProjects.slice(start, start + PAGE_SIZE)
  }, [filteredProjects, currentPage])

  return (
    <div className="min-h-screen bg-blueprint-ink text-blueprint-paper selection:bg-brass selection:text-blueprint-ink animate-fade-in">
      {/* Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-chalk-line/10 bg-blueprint-ink/90 px-8 py-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-heading text-xl font-bold tracking-widest uppercase transition-opacity hover:opacity-80"
        >
          <span className="text-brass">SCH</span>
          <span className="text-chalk-line">EMATIC</span>
        </button>

        <div className="flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-olive-success animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-widest text-chalk-line/60">
              {user?.name ?? user?.email ?? 'Storyteller'}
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

        {/* Prominent Idea-to-Story Prompt Box + Example Story Cards */}
        <section
          aria-label="Describe your idea"
          className="mb-10 rounded border border-brass/30 bg-blueprint-ink/70 p-6 shadow-lg"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-chalk-line">
                Describe your idea
              </h2>
              <p className="font-body text-xs text-chalk-line/60 mt-0.5">
                Type how your app, shop, clinic, or team works in plain words and watch it become an interactive 3D story.
              </p>
            </div>
            {ideaFallbackNotice && (
              <span
                data-testid="fallback-helper-notice"
                className="inline-flex items-center rounded border border-signal-cyan/35 bg-signal-cyan/10 px-2.5 py-1 font-mono text-[11px] text-signal-cyan"
              >
                {ideaFallbackNotice}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              data-testid="describe-idea-input"
              placeholder="Describe your idea (e.g. How a local bakery takes orders and delivers warm pastries)"
              value={ideaPrompt}
              onChange={(e) => setIdeaPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleGenerateFromIdea()}
              className="flex-1 rounded border border-chalk-line/20 bg-blueprint-ink px-4 py-2.5 font-body text-sm text-chalk-line placeholder-chalk-line/35 focus:border-brass focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleGenerateFromIdea()}
              disabled={!ideaPrompt.trim() || isGeneratingIdea}
              className="rounded bg-signal-cyan px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-signal-cyan/90 disabled:opacity-45"
            >
              {isGeneratingIdea ? 'Building story…' : 'Create 3D Story'}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/45 mr-1">
              Try an example:
            </span>
            {STORY_IDEA_EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                disabled={isGeneratingIdea}
                onClick={() => {
                  setIdeaPrompt(ex.prompt)
                  handleGenerateFromIdea(ex.prompt)
                }}
                className="rounded border border-chalk-line/20 bg-blueprint-ink/60 px-3 py-1 font-body text-xs text-chalk-line/80 hover:border-brass/50 hover:text-brass transition-colors disabled:opacity-45"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </section>

        {/* Metric Bar */}
        <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">Total Stories</p>
            <p className="mt-1 font-heading text-3xl font-bold text-brass">{projects.length}</p>
          </div>
          <div className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">Drafts</p>
            <p className="mt-1 font-heading text-3xl font-bold text-chalk-line">
              {projects.filter((p) => p.visibility === 'private').length}
            </p>
          </div>
          <div className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40">Shared links</p>
            <p className="mt-1 font-heading text-3xl font-bold text-signal-cyan">
              {projects.filter((p) => p.visibility === 'link_shared').length}
            </p>
          </div>
        </div>

        {/* Action Header & Search */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-bold uppercase tracking-tight text-chalk-line">
              My stories
            </h1>
            <p className="font-body text-xs text-chalk-line/50 mt-1">
              Open a story to edit its steps or share a live interactive link.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search stories..."
                value={rawSearch}
                onChange={(e) => setRawSearch(e.target.value)}
                className="w-48 sm:w-64 rounded border border-chalk-line/20 bg-blueprint-ink/80 px-3 py-1.5 font-mono text-xs text-chalk-line placeholder-chalk-line/30 focus:border-brass focus:outline-none"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex rounded border border-chalk-line/20 p-0.5">
              {(['all', 'private', 'link_shared'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setFilter(type)
                    setCurrentPage(1)
                  }}
                  className={`px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                    filter === type ? 'bg-brass text-blueprint-ink font-semibold' : 'text-chalk-line/60 hover:text-chalk-line'
                  }`}
                >
                  {type === 'all' ? 'All' : type === 'private' ? 'Drafts' : 'Shared'}
                </button>
              ))}
            </div>

            {/* Tell a Story Modal CTA */}
            <button
              type="button"
              onClick={() => setIsAIModalOpen(true)}
              className="flex items-center gap-1.5 rounded border border-brass/40 bg-brass/10 px-4 py-2 font-mono text-xs uppercase tracking-widest text-brass transition-all hover:bg-brass hover:text-blueprint-ink font-bold"
            >
              <span>✦</span> Tell a story
            </button>

            {/* New Story CTA */}
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="rounded bg-brass px-5 py-2 font-mono text-xs uppercase tracking-widest text-blueprint-ink transition-colors hover:bg-polished-brass font-bold"
            >
              + New story
            </button>
          </div>
        </div>

        {/* Quick New Story Inline Dialog */}
        {isCreating && (
          <div className="mb-8 rounded border border-brass/40 bg-blueprint-ink/80 p-6 animate-fade-in">
            <h3 className="font-heading text-sm font-bold uppercase tracking-widest text-brass mb-3">
              Create a new story
            </h3>
            <div className="flex gap-4">
              <input
                type="text"
                placeholder="Story title (e.g. Food delivery from kitchen to door)"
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
                {createProjectMutation.isPending ? 'Creating...' : 'Confirm'}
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

        {/* Loading Skeleton */}
        {isLoading && (
          <div data-testid="projects-loading-skeleton" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="rounded border border-chalk-line/10 bg-blueprint-ink/40 p-6 animate-pulse"
              >
                <div className="h-4 w-3/4 bg-chalk-line/20 rounded mb-3" />
                <div className="h-3 w-full bg-chalk-line/10 rounded mb-2" />
                <div className="h-3 w-1/2 bg-chalk-line/10 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error State with Retry */}
        {!isLoading && isError && (
          <div data-testid="projects-error-state" className="flex flex-col items-center justify-center rounded border border-oxide-red/30 bg-blueprint-ink/60 p-12 text-center my-8">
            <div className="h-2.5 w-2.5 rounded-full bg-oxide-red mb-3" />
            <h3 className="font-heading text-base font-bold uppercase tracking-tight text-chalk-line mb-1">
              Could not load your stories
            </h3>
            <p className="font-body text-xs text-chalk-line/60 max-w-sm mb-5">
              {(error as any)?.response?.data?.detail || (error as any)?.message || 'An error occurred while fetching your stories.'}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded border border-brass/50 bg-brass/10 px-5 py-2 font-mono text-xs uppercase tracking-widest text-brass hover:bg-brass hover:text-blueprint-ink transition-colors font-bold"
            >
              ↻ Retry
            </button>
          </div>
        )}

        {/* Empty State when zero projects exist */}
        {!isLoading && !isError && projects.length === 0 && (
          <div data-testid="empty-projects-state" className="flex flex-col items-center justify-center rounded border border-chalk-line/15 bg-blueprint-ink/40 p-12 text-center my-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-brass/30 bg-brass/10 text-brass mb-4">
              <span className="text-xl">✦</span>
            </div>
            <h3 className="font-heading text-lg font-bold uppercase tracking-tight text-chalk-line mb-2">
              No stories yet
            </h3>
            <p className="font-body text-xs text-chalk-line/60 max-w-sm mb-6">
              Describe an idea above or create your first interactive 3D story.
            </p>
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="rounded bg-brass px-6 py-2.5 font-mono text-xs uppercase tracking-widest text-blueprint-ink font-bold hover:bg-polished-brass transition-colors"
            >
              + New story
            </button>
          </div>
        )}

        {/* Filter Mismatch State */}
        {!isLoading && !isError && projects.length > 0 && paginatedProjects.length === 0 && (
          <div className="rounded border border-chalk-line/15 bg-blueprint-ink/30 p-10 text-center my-8">
            <p className="font-mono text-xs uppercase tracking-widest text-chalk-line/60">
              No stories match that filter
            </p>
            <button
              type="button"
              onClick={() => {
                setRawSearch('')
                setFilter('all')
              }}
              className="mt-4 font-mono text-xs text-brass hover:underline uppercase tracking-wider"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Grid of Projects */}
        {!isLoading && !isError && paginatedProjects.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedProjects.map((project) => (
              <div
                key={project.id}
                onMouseEnter={() => setHoveredCardId(String(project.id))}
                onMouseLeave={() => setHoveredCardId((cur) => (cur === String(project.id) ? null : cur))}
              >
                <SpatialCard
                  onClick={() => navigate(`/projects/${project.id}/edit`)}
                  className="cursor-pointer rounded border border-chalk-line/15 bg-blueprint-ink/50 p-6 transition-all hover:border-brass/40"
                >
                  <CardThumbnailPreview
                    projectId={String(project.id)}
                    isHovered={hoveredCardId === String(project.id)}
                    onHoverStart={startHover}
                    onHoverEnd={stopHover}
                  />
                  <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="h-2 w-2 rounded-full bg-signal-cyan" />
                      <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/50">
                        {project.visibility === 'link_shared' ? 'Shared Link' : 'Draft'}
                      </span>
                    </div>
                    <h3 className="font-heading text-lg font-bold uppercase tracking-tight text-chalk-line">
                      {project.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, String(project.id))}
                    className="p-1 font-mono text-xs text-chalk-line/30 hover:text-oxide-red transition-colors"
                    title="Delete Schematic"
                  >
                    ✕
                  </button>
                </div>

                <p className="font-body text-xs text-chalk-line/60 mt-3 line-clamp-2">
                  {project.description || 'Interactive 3D spatial node flow.'}
                </p>

                <div className="mt-6 flex items-center justify-between border-t border-chalk-line/10 pt-4 font-mono text-[10px] text-chalk-line/40">
                  <span>Updated {safeFormatDate(project.updated_at)}</span>
                  <span className="text-brass group-hover:translate-x-1 transition-transform">
                    Open Story →
                  </span>
                </div>
              </SpatialCard>
            </div>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {!isLoading && totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="rounded border border-chalk-line/20 px-3 py-1 font-mono text-xs text-chalk-line/60 disabled:opacity-30 hover:text-chalk-line"
            >
              ← Previous
            </button>
            <span className="font-mono text-xs text-brass">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-chalk-line/20 px-3 py-1 font-mono text-xs text-chalk-line/60 disabled:opacity-30 hover:text-chalk-line"
            >
              Next →
            </button>
          </div>
        )}
      </main>

      {/* AI Scene Generator Modal */}
      <AISceneGeneratorModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        onSceneCreated={(proj) => {
          queryClient.invalidateQueries({ queryKey: ['projects'] })
          if (proj) {
            navigate(`/projects/${proj.id}/edit`)
          }
        }}
      />
    </div>
  )
}