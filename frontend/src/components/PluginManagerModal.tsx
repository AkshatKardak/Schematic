import { useState, useEffect } from 'react'
import { fetchPlugins, togglePluginStatus, type PluginManifest } from '../lib/plugins'

interface PluginManagerModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function PluginManagerModal({ isOpen, onClose }: PluginManagerModalProps) {
  const [plugins, setPlugins] = useState<PluginManifest[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      setLoading(true)
      fetchPlugins().then((data) => {
        setPlugins(data)
        setLoading(false)
      })
    }
  }, [isOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleToggle = async (pluginId: string, currentEnabled: boolean) => {
    setUpdatingId(pluginId)
    try {
      const updated = await togglePluginStatus(pluginId, !currentEnabled)
      setPlugins((prev) =>
        prev.map((p) => (p.plugin_id === pluginId ? { ...p, enabled: updated.enabled } : p))
      )
    } catch {
      // Local optimistic toggle fallback
      setPlugins((prev) =>
        prev.map((p) => (p.plugin_id === pluginId ? { ...p, enabled: !currentEnabled } : p))
      )
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="plugin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-brass/40 bg-blueprint-ink/95 p-6 text-blueprint-paper shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-chalk-line/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-brass/10 border border-brass/30 text-brass font-mono font-bold text-xs">
              PLG
            </div>
            <div>
              <h2 id="plugin-modal-title" className="font-heading text-lg font-bold uppercase tracking-tight text-chalk-line">
                Schematic Plugin Registry
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-widest text-brass">
                EXTEND 3D NODES & EXTERNAL TELEMETRY FEEDS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded p-1 font-mono text-xs text-chalk-line/50 hover:text-chalk-line"
          >
            ✕
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center font-mono text-xs text-chalk-line/50 animate-pulse">
            Querying active plugin manifests...
          </div>
        ) : (
          <div className="mt-4 space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {plugins.map((plugin) => (
              <div
                key={plugin.plugin_id}
                className="flex items-start justify-between rounded border border-chalk-line/15 bg-blueprint-ink/60 p-4 transition-colors hover:border-chalk-line/30"
              >
                <div className="max-w-md">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-sm font-bold text-chalk-line uppercase">
                      {plugin.name}
                    </h3>
                    <span className="font-mono text-[9px] text-brass border border-brass/30 px-1.5 py-0.2 rounded">
                      v{plugin.version}
                    </span>
                  </div>
                  <p className="font-body text-xs text-chalk-line/70 mt-1">
                    {plugin.description}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {plugin.node_types.map((nt) => (
                      <span
                        key={nt}
                        className="rounded bg-blueprint-ink/80 border border-chalk-line/10 px-2 py-0.5 font-mono text-[9px] text-signal-cyan"
                      >
                        +{nt}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={updatingId === plugin.plugin_id}
                  onClick={() => handleToggle(plugin.plugin_id, plugin.enabled)}
                  className={`rounded px-3 py-1.5 font-mono text-xs uppercase tracking-wider font-semibold transition-all ${
                    plugin.enabled
                      ? 'bg-olive-success/20 border border-olive-success/50 text-olive-success hover:bg-olive-success/30'
                      : 'bg-chalk-line/10 border border-chalk-line/20 text-chalk-line/50 hover:text-chalk-line'
                  }`}
                >
                  {plugin.enabled ? 'Enabled ✓' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-chalk-line/10 pt-4">
          <span className="font-mono text-[10px] text-chalk-line/50">
            {plugins.filter((p) => p.enabled).length} of {plugins.length} plugins active
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-brass text-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
