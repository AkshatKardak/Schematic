import { useState } from 'react'
import { api } from '../lib/api'

interface Suggestion {
  title: string
  description: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onAcceptStages: (stages: { title: string; description: string }[]) => void
}

export default function DraftFromDocsModal({ isOpen, onClose, onAcceptStages }: Props) {
  const [docText, setDocText] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [selected, setSelected] = useState<boolean[]>([])
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleParse = async () => {
    if (!docText.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.post<{ suggestions: Suggestion[] }>('/markdown/suggest-stages', { content: docText })
      const list: Suggestion[] = res.data?.suggestions || []
      setSuggestions(list)
      setSelected(list.map(() => true))
      if (list.length === 0) {
        setError('No headings or stage patterns found in provided text. Try using ## Headings.')
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to parse documentation.')
    } finally {
      setLoading(false)
    }
  }

  const handleApply = () => {
    const chosen = suggestions.filter((_, i) => selected[i])
    onAcceptStages(chosen)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-steel-border w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-steel-border flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-graphite-text">Draft from Documentation</h3>
            <p className="font-body text-xs text-graphite-muted">Paste your technical spec or markdown to extract stage candidates.</p>
          </div>
          <button onClick={onClose} className="text-graphite-muted hover:text-graphite-text">✕</button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {suggestions.length === 0 ? (
            <div className="space-y-3">
              <label className="font-mono text-xs uppercase tracking-widest text-graphite-muted block">
                Markdown / Technical Spec Text
              </label>
              <textarea
                value={docText}
                onChange={e => setDocText(e.target.value)}
                placeholder="## Step 1: Client Authentication&#10;Customer sends JWT bearer token in auth header...&#10;&#10;## Step 2: Database Lookup&#10;Query PostgreSQL for user metadata..."
                rows={10}
                className="w-full font-mono text-xs p-3 border border-steel-border rounded bg-blueprint-paper/30 text-graphite-text focus:outline-none focus:border-brass"
              />
              {error && <p className="font-mono text-xs text-oxide-red">{error}</p>}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-graphite-muted uppercase">Candidate Stages ({suggestions.length})</span>
                <button
                  type="button"
                  onClick={() => setSuggestions([])}
                  className="font-mono text-xs text-brass hover:underline"
                >
                  ← Edit Text
                </button>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {suggestions.map((s, i) => (
                  <div key={i} className="border border-steel-border rounded p-3 bg-blueprint-paper/20 flex gap-3 items-start">
                    <input
                      type="checkbox"
                      checked={selected[i]}
                      onChange={e => {
                        const updated = [...selected]
                        updated[i] = e.target.checked
                        setSelected(updated)
                      }}
                      className="mt-1 accent-brass"
                    />
                    <div className="flex-1 space-y-1">
                      <input
                        type="text"
                        value={s.title}
                        onChange={e => {
                          const updated = [...suggestions]
                          updated[i].title = e.target.value
                          setSuggestions(updated)
                        }}
                        className="w-full font-body text-xs font-semibold text-graphite-text bg-transparent border-b border-dashed border-steel-border focus:outline-none"
                      />
                      <textarea
                        value={s.description}
                        onChange={e => {
                          const updated = [...suggestions]
                          updated[i].description = e.target.value
                          setSuggestions(updated)
                        }}
                        rows={2}
                        className="w-full font-body text-xs text-graphite-muted bg-transparent resize-none focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-steel-border bg-blueprint-paper/30 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="font-mono text-xs uppercase px-4 py-2 border border-steel-border rounded text-graphite-muted hover:text-graphite-text"
          >
            Cancel
          </button>
          {suggestions.length === 0 ? (
            <button
              onClick={handleParse}
              disabled={loading || !docText.trim()}
              className="font-mono text-xs uppercase tracking-widest px-5 py-2 bg-brass hover:bg-polished-brass disabled:opacity-50 text-blueprint-ink rounded font-semibold"
            >
              {loading ? 'Parsing…' : 'Extract Stages'}
            </button>
          ) : (
            <button
              onClick={handleApply}
              disabled={!selected.some(Boolean)}
              className="font-mono text-xs uppercase tracking-widest px-5 py-2 bg-olive-success hover:bg-olive-success/90 disabled:opacity-50 text-white rounded font-semibold"
            >
              Import Selected ({selected.filter(Boolean).length})
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
