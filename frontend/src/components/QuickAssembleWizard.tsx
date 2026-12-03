import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, AlertTriangle, Share2, SlidersHorizontal, Sparkles, Check, Copy } from 'lucide-react'
import { scenes } from '../lib/api'
import { useUiStore } from '../stores/uiStore'
import type { Scene } from '../lib/types'

const BUILDING_CHOICES = [
  { id: 'web_app', label: 'Web App' },
  { id: 'online_store', label: 'Online Store' },
  { id: 'mobile_app', label: 'Mobile App' },
  { id: 'saas_tool', label: 'Customer Portal' },
  { id: 'approval_workflow', label: 'Approval Process' },
  { id: 'api_service', label: 'Partner API' },
]

const AUDIENCE_CHOICES = [
  { id: 'customers', label: 'Public Customers' },
  { id: 'internal_team', label: 'Internal Team' },
  { id: 'partners', label: 'External Partners' },
  { id: 'automated', label: 'Automated Jobs' },
]

const CAPABILITY_CHOICES = [
  { id: 'user_accounts', label: 'Sign-In & Accounts' },
  { id: 'payments', label: 'Payments & Billing' },
  { id: 'file_uploads', label: 'File Uploads' },
  { id: 'notifications', label: 'Emails & Alerts' },
  { id: 'live_updates', label: 'Live Updates' },
  { id: 'ai_features', label: 'Smart Search / AI' },
  { id: 'scheduled_reports', label: 'Reports & Schedules' },
  { id: 'approvals', label: 'Review & Sign-Off' },
  { id: 'audit_trail', label: 'Activity History' },
]

interface QuickAssembleWizardProps {
  projectId: string
  onSwitchToImporter: (formatId: 'docker_compose' | 'openapi') => void
}

export default function QuickAssembleWizard({ projectId, onSwitchToImporter }: QuickAssembleWizardProps) {
  const navigate = useNavigate()
  const [building, setBuilding] = useState<string>('web_app')
  const [audience, setAudience] = useState<string>('customers')
  const [capabilities, setCapabilities] = useState<string[]>(['user_accounts'])
  const [promptInput, setPromptInput] = useState('')
  const [suggestNote, setSuggestNote] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [highAvailabilityDb, setHighAvailabilityDb] = useState(false)
  const [isAssembling, setIsAssembling] = useState(false)
  const [assembledScene, setAssembledScene] = useState<Scene | null>(null)
  const [defaultsApplied, setDefaultsApplied] = useState<string[]>([])
  const [spofFindings, setSpofFindings] = useState<Array<{ title: string; explanation: string }>>([])
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const toggleCap = (id: string) => {
    setCapabilities((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    )
  }

  const handleSuggestFromPrompt = async () => {
    if (!promptInput.trim()) return
    try {
      const res = await scenes.suggestChips(promptInput)
      if (res.building) setBuilding(res.building)
      if (res.audience) setAudience(res.audience)
      if (Array.isArray(res.capabilities) && res.capabilities.length > 0) {
        setCapabilities(res.capabilities)
      }
      setSuggestNote(res.note || '')
    } catch {
      setSuggestNote('Suggestions may be limited offline; adjust chips directly below.')
    }
  }

  const handleAssemble = async () => {
    setIsAssembling(true)
    setSpofFindings([])
    setShareUrl(null)
    try {
      const res = await scenes.assemble(projectId, {
        building,
        audience,
        capabilities,
        advanced_overrides: { high_availability_db: highAvailabilityDb },
      })
      setAssembledScene(res.scene)
      setDefaultsApplied(res.defaults_applied || [])
      useUiStore.getState().showToast('Architecture assembled cleanly in 3D.', 'success', 4000)
    } catch {
      useUiStore.getState().showToast('Could not assemble right now — check connection.', 'error', 5000)
    } finally {
      setIsAssembling(false)
    }
  }

  const handleBreakIt = async () => {
    if (!assembledScene) return
    try {
      const res = await scenes.getSpofs(assembledScene.id)
      const list = Array.isArray(res.spofs) ? res.spofs : []
      setSpofFindings(list)
    } catch {
      useUiStore.getState().showToast('Failure check unavailable right now.', 'error', 4000)
    }
  }

  const handleShare = async () => {
    if (!assembledScene) return
    try {
      const published = await scenes.publish(assembledScene.id)
      const url = `${window.location.origin}/p/${published.share_slug}`
      setShareUrl(url)
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url).catch(() => undefined)
        setCopied(true)
      }
      useUiStore.getState().showToast('Share link ready!', 'success', 4000)
    } catch {
      useUiStore.getState().showToast('Could not publish share link yet.', 'error', 4000)
    }
  }

  return (
    <section
      aria-label="Quick Architecture Assembler"
      className="bg-[#091B2E] border border-brass/30 rounded-xl p-5 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brass" />
            <span>Build in 3 Taps (Zero Jargon)</span>
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Every step is optional. Or jump straight into{' '}
            <button
              type="button"
              onClick={() => onSwitchToImporter('docker_compose')}
              className="text-signal-cyan underline underline-offset-2 hover:text-white"
            >
              Docker Compose
            </button>{' '}
            /{' '}
            <button
              type="button"
              onClick={() => onSwitchToImporter('openapi')}
              className="text-signal-cyan underline underline-offset-2 hover:text-white"
            >
              OpenAPI
            </button>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="px-3 py-1.5 rounded border border-slate-700 text-xs text-slate-300 hover:border-brass hover:text-white flex items-center gap-1.5"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{showAdvanced ? 'Hide Advanced' : 'Advanced'}</span>
        </button>
      </div>

      {/* Optional Plain-English Pre-fill */}
      <div className="space-y-1.5">
        <div className="flex gap-2">
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Optional: Describe what you're building to pre-select choices..."
            className="flex-1 bg-[#050E18] text-slate-100 placeholder-slate-500 text-xs px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-brass"
          />
          <button
            type="button"
            onClick={handleSuggestFromPrompt}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
          >
            Auto-Pick
          </button>
        </div>
        {suggestNote && (
          <p className="text-[11px] text-slate-400">{suggestNote}</p>
        )}
      </div>

      {/* Step 1 */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-200">1. What are you building? <span className="text-slate-500 font-normal">(skippable)</span></div>
        <div className="flex flex-wrap gap-2">
          {BUILDING_CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setBuilding(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                building === c.id
                  ? 'bg-brass text-blueprint-ink font-bold'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Step 2 */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-200">2. Who uses it? <span className="text-slate-500 font-normal">(skippable)</span></div>
        <div className="flex flex-wrap gap-2">
          {AUDIENCE_CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setAudience(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                audience === c.id
                  ? 'bg-brass text-blueprint-ink font-bold'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Step 3 */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-200">3. What does it need? <span className="text-slate-500 font-normal">(pick any or skip)</span></div>
        <div className="flex flex-wrap gap-2">
          {CAPABILITY_CHOICES.map((c) => {
            const active = capabilities.includes(c.id)
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCap(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  active
                    ? 'bg-signal-cyan text-blueprint-ink font-bold'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {active ? '✓ ' : ''}{c.label}
              </button>
            )
          })}
        </div>
      </div>

      {showAdvanced && (
        <div className="p-3 rounded-lg border border-slate-800 bg-[#050E18] space-y-2 text-xs text-slate-300">
          <div className="font-mono text-[10px] uppercase tracking-widest text-brass">
            Silent Technical Defaults (Click to Override)
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={highAvailabilityDb}
              onChange={(e) => setHighAvailabilityDb(e.target.checked)}
            />
            <span>Enable backup database replica (removes main database single point of failure)</span>
          </label>
          <p className="text-[11px] text-slate-400">
            By default we use a single managed database copy over HTTPS so failure checks show you what breaks first.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-testid="assemble-3d-btn"
          onClick={handleAssemble}
          disabled={isAssembling}
          className="px-5 py-2.5 bg-brass hover:bg-polished-brass text-blueprint-ink text-xs font-bold uppercase tracking-wider rounded transition"
        >
          {isAssembling ? 'Assembling...' : 'Assemble in 3D'}
        </button>

        {assembledScene && (
          <span className="text-xs text-emerald-400 flex items-center gap-1">
            <Check className="w-3.5 h-3.5" />
            Ready: {assembledScene.nodes?.length ?? 0} parts, {assembledScene.edges?.length ?? 0} connections
          </span>
        )}
      </div>

      {/* 3 Immediate Post-Assembly Actions */}
      {assembledScene && (
        <div className="pt-4 border-t border-slate-800 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              data-testid="post-assemble-play-btn"
              onClick={() => navigate(`/projects/${projectId}/builder`)}
              className="py-3 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow"
            >
              <Play className="w-4 h-4" />
              <span>Play</span>
            </button>
            <button
              type="button"
              data-testid="post-assemble-break-btn"
              onClick={handleBreakIt}
              className="py-3 px-4 rounded-lg bg-amber-600/90 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Break it</span>
            </button>
            <button
              type="button"
              data-testid="post-assemble-share-btn"
              onClick={handleShare}
              className="py-3 px-4 rounded-lg bg-signal-cyan hover:bg-white text-blueprint-ink text-xs font-bold flex items-center justify-center gap-2 shadow"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>

          {defaultsApplied.length > 0 && showAdvanced && (
            <ul className="text-[11px] text-slate-400 list-disc pl-4 space-y-0.5">
              {defaultsApplied.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          )}

          {spofFindings.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/40 space-y-1.5">
              <div className="text-xs font-bold text-amber-300">What breaks if one part goes down:</div>
              {spofFindings.map((s, idx) => (
                <p key={idx} className="text-xs text-slate-200">• {s.explanation}</p>
              ))}
            </div>
          )}

          {shareUrl && (
            <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/40 flex items-center justify-between gap-2 text-xs">
              <a href={shareUrl} className="text-signal-cyan underline truncate">{shareUrl}</a>
              <span className="text-emerald-400 flex items-center gap-1 shrink-0">
                <Copy className="w-3.5 h-3.5" />
                {copied ? 'Copied' : 'Ready'}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
