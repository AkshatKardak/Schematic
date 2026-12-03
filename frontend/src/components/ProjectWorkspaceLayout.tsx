import React, { useEffect } from 'react'
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom'
import {
  Folder,
  Layers,
  Sparkles,
  PlayCircle,
  History,
  BarChart3,
  Image as ImageIcon,
  Settings,
  ArrowLeft,
  Eye,
  Send,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { useProject, useScenesForProject, usePublishScene } from '../lib/hooks'
import { useUIStore } from '../stores/uiStore'
import { FEATURE_FLAGS } from '../lib/featureFlags'

interface Props {
  children: React.ReactNode
  activeTab: 'overview' | 'builder' | 'generate' | 'simulate' | 'versions' | 'analytics' | 'assets' | 'settings'
}

export default function ProjectWorkspaceLayout({ children, activeTab }: Props) {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const showToast = useUIStore((s) => s.showToast)

  const projectId = id || '1'
  const { data: project, isLoading: projLoading, isError: projError, error: projErr } = useProject(projectId)
  const { data: scenes = [], isError: scenesError, error: scenesErr } = useScenesForProject(projectId)
  const publishMutation = usePublishScene()

  useEffect(() => {
    const err = projErr || scenesErr
    const isErr = projError || scenesError
    if (isErr && err) {
      const status = (err as any)?.response?.status || (err as any)?.status
      if (status === 404) {
        showToast('Project not found', 'error')
        navigate('/dashboard', { replace: true })
      }
    }
  }, [projError, scenesError, projErr, scenesErr, navigate, showToast])

  const is404 =
    (projError && ((projErr as any)?.response?.status === 404 || (projErr as any)?.status === 404)) ||
    (scenesError && ((scenesErr as any)?.response?.status === 404 || (scenesErr as any)?.status === 404))

  if (is404) {
    return (
      <div className="min-h-screen bg-blueprint-ink flex items-center justify-center">
        <p className="font-mono text-xs uppercase tracking-widest text-chalk-line/60">
          Project not found. Redirecting to dashboard…
        </p>
      </div>
    )
  }

  const currentScene = scenes[0]
  const isPublished = currentScene?.status === 'published'

  const handlePublish = () => {
    if (currentScene) {
      publishMutation.mutate(currentScene.id, {
        onSuccess: (data) => {
          if (data.share_slug) {
            navigate(`/p/${data.share_slug}`)
          }
        },
      })
    }
  }

  const handlePreview = () => {
    if (currentScene?.share_slug) {
      navigate(`/p/${currentScene.share_slug}`)
    } else if (currentScene) {
      publishMutation.mutate(currentScene.id, {
        onSuccess: (data) => navigate(`/p/${data.share_slug}`),
      })
    }
  }

  const navItems = [
    { key: 'builder', label: 'Scene Builder', path: `/projects/${projectId}/builder`, icon: Layers },
    { key: 'generate', label: 'Build / Import', path: `/projects/${projectId}/generate`, icon: Sparkles, badge: '3-Tap' },
    { key: 'simulate', label: 'Break It / Test', path: `/projects/${projectId}/simulate`, icon: PlayCircle },
    ...(FEATURE_FLAGS.versionsTab
      ? [{ key: 'versions', label: 'Version History', path: `/projects/${projectId}/versions`, icon: History }]
      : []),
    ...(FEATURE_FLAGS.analyticsTab
      ? [{ key: 'analytics', label: 'Analytics', path: `/projects/${projectId}/analytics`, icon: BarChart3 }]
      : []),
    { key: 'assets', label: 'Assets', path: `/projects/${projectId}/assets`, icon: ImageIcon },
    { key: 'settings', label: 'Settings', path: `/projects/${projectId}/settings`, icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-[#071320] text-slate-100 flex flex-col font-sans">
      {/* Top Header Navigation Bar */}
      <header className="h-14 border-b border-slate-800/80 bg-[#0B1D30]/90 px-4 flex items-center justify-between z-30 sticky top-0">
        <div className="flex items-center space-x-3">
          <Link
            to="/dashboard"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="h-4 w-px bg-slate-700/60" />
          <div className="flex items-center space-x-2 text-sm">
            <Link to="/dashboard" className="text-slate-400 hover:text-slate-200">
              Projects
            </Link>
            <span className="text-slate-600">/</span>
            <span className="font-semibold text-white truncate max-w-[200px]">
              {projLoading ? 'Loading...' : project?.name || 'Untitled Project'}
            </span>
          </div>

          <div className="flex items-center space-x-2 ml-4">
            <span
              className={`px-2 py-0.5 text-xs rounded-full font-medium flex items-center space-x-1 ${
                isPublished
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}
            >
              {isPublished ? (
                <>
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Published
                </>
              ) : (
                <>
                  <AlertCircle className="w-3 h-3 mr-1" /> Draft
                </>
              )}
            </span>
            <span className="text-xs text-slate-400 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Autosaved</span>
            </span>
          </div>
        </div>

        {/* Top Header Actions */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handlePreview}
            disabled={!currentScene}
            className="px-3 py-1.5 text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700/60 transition flex items-center space-x-1.5 disabled:opacity-50"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <Link
            to={`/projects/${projectId}/simulate`}
            className="px-3 py-1.5 text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700/60 transition flex items-center space-x-1.5"
          >
            <PlayCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span>Simulate</span>
          </Link>
          <button
            onClick={handlePublish}
            disabled={publishMutation.isPending || !currentScene}
            className="px-3.5 py-1.5 text-xs font-medium bg-amber-600 hover:bg-amber-500 text-slate-950 font-semibold rounded-lg shadow-md transition flex items-center space-x-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{publishMutation.isPending ? 'Publishing...' : 'Publish'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Persistent Workspace Sidebar */}
        <aside className="w-60 border-r border-slate-800/80 bg-[#071320] flex flex-col justify-between select-none">
          <div className="p-3 space-y-1">
            <div className="px-3 py-2 text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
              Workspace Views
            </div>
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.key
              return (
                <Link
                  key={item.key}
                  to={item.path}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                    isActive
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded-sm bg-brass/15 text-brass border border-brass/30">
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>

          {/* Quick Scene Info Footnote */}
          <div className="p-3 border-t border-slate-800/80 bg-[#050E18]">
            <div className="text-[11px] font-medium text-slate-400 mb-1">Active Scene</div>
            <div className="text-xs text-slate-200 font-semibold truncate">
              {currentScene?.title || currentScene?.config_json?.stages?.[0]?.title || 'Default Pipeline'}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {currentScene?.stages?.length || currentScene?.config_json?.stages?.length || 0} Stages Configured
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 bg-[#050E18] overflow-y-auto flex flex-col">
          {children}
        </main>
      </div>
    </div>
  )
}
