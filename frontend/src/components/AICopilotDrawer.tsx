import React, { useState, useEffect } from 'react'
import { ai } from '../lib/api'

interface AICopilotDrawerProps {
  isOpen: boolean
  onClose: () => void
  stages: any[]
  connections?: any[]
  onHighlightNodes?: (nodeIds: string[]) => void
  onApplyPatch?: (patch: any, recommendation: any) => void
}

export default function AICopilotDrawer({
  isOpen,
  onClose,
  stages,
  connections,
  onHighlightNodes,
  onApplyPatch,
}: AICopilotDrawerProps) {
  const [activeTab, setActiveTab] = useState<'audit' | 'chat'>('audit')
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<any>(null)
  const [chatQuery, setChatQuery] = useState('')
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'ai'; text: string; highlights?: string[] }>>([
    {
      sender: 'ai',
      text: "👋 I am your 3D Architecture Copilot. Ask me anything about single points of failure, security risks, traffic bottlenecks, or optimization recommendations!",
    },
  ])

  // Run topological audit on open or stage changes
  useEffect(() => {
    if (!isOpen || stages.length === 0) return
    let isMounted = true
    setLoading(true)

    ai.analyzeTopology(stages, connections)
      .then((data) => {
        if (isMounted) setAnalysis(data)
      })
      .catch((err) => {
        console.warn('ML Topology analysis error:', err)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [isOpen, stages, connections])

  const handleSendChat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const query = chatQuery.trim()
    if (!query) return

    setChatQuery('')
    setChatHistory((prev) => [...prev, { sender: 'user', text: query }])
    setLoading(true)

    try {
      const res = await ai.queryCopilot(query, stages, connections)
      setChatHistory((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: res.answer,
          highlights: res.highlight_node_ids,
        },
      ])
      if (res.highlight_node_ids && res.highlight_node_ids.length > 0 && onHighlightNodes) {
        onHighlightNodes(res.highlight_node_ids)
      }
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: '⚠️ Unable to complete copilot query. Please try again.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-96 md:w-[450px] bg-[#07121E] border-l border-chalk-line/20 shadow-2xl flex flex-col font-mono text-xs text-blueprint-paper">
      {/* Header */}
      <div className="p-4 border-b border-chalk-line/15 flex items-center justify-between bg-[#081524]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-signal-cyan animate-pulse" />
          <h2 className="font-heading text-sm uppercase tracking-wider text-chalk-line font-bold">
            3D ARCHITECTURE COPILOT & AUDIT
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded text-chalk-line/60 hover:text-chalk-line hover:bg-chalk-line/10 transition-colors"
        >
          ✕
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 border-b border-chalk-line/15 bg-[#0A1624]">
        <button
          onClick={() => setActiveTab('audit')}
          className={`py-2.5 text-center font-bold tracking-wider uppercase transition-colors ${
            activeTab === 'audit'
              ? 'text-signal-cyan border-b-2 border-signal-cyan bg-[#07121E]'
              : 'text-chalk-line/50 hover:text-chalk-line'
          }`}
        >
          🛡️ ML Risk Radar
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`py-2.5 text-center font-bold tracking-wider uppercase transition-colors ${
            activeTab === 'chat'
              ? 'text-brass border-b-2 border-brass bg-[#07121E]'
              : 'text-chalk-line/50 hover:text-chalk-line'
          }`}
        >
          ✦ AI Reasoning Chat
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'audit' && (
          <>
            {loading && !analysis ? (
              <div className="flex items-center justify-center py-16 text-chalk-line/50">
                <span className="animate-spin mr-2">⚙</span> Computing graph intelligence & risk scores...
              </div>
            ) : analysis ? (
              <div className="space-y-4">
                {/* Score Cards */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded border border-chalk-line/15 bg-[#081524] text-center">
                    <p className="text-[10px] text-chalk-line/50 uppercase">Reliability</p>
                    <p className={`text-lg font-bold ${analysis.reliability_score >= 80 ? 'text-green-400' : analysis.reliability_score >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {analysis.reliability_score}%
                    </p>
                  </div>
                  <div className="p-3 rounded border border-chalk-line/15 bg-[#081524] text-center">
                    <p className="text-[10px] text-chalk-line/50 uppercase">Security</p>
                    <p className={`text-lg font-bold ${analysis.security_score >= 80 ? 'text-green-400' : analysis.security_score >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {analysis.security_score}%
                    </p>
                  </div>
                  <div className="p-3 rounded border border-chalk-line/15 bg-[#081524] text-center">
                    <p className="text-[10px] text-chalk-line/50 uppercase">Scalability</p>
                    <p className={`text-lg font-bold ${analysis.scalability_score >= 80 ? 'text-green-400' : analysis.scalability_score >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {analysis.scalability_score}%
                    </p>
                  </div>
                </div>

                {/* Single Points of Failure */}
                <div className="p-3 rounded border border-red-500/30 bg-red-950/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-red-400 uppercase tracking-wide">
                      🚨 Single Points of Failure ({analysis.spof_nodes?.length || 0})
                    </span>
                  </div>
                  {analysis.spof_nodes?.length > 0 ? (
                    <div className="space-y-2 mt-2">
                      {analysis.spof_nodes.map((n: any) => (
                        <div
                          key={n.node_id}
                          className="p-2 rounded bg-[#0A1624] border border-red-500/20 flex flex-col gap-1 cursor-pointer hover:border-red-400"
                          onClick={() => onHighlightNodes && onHighlightNodes([n.node_id])}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-chalk-line">{n.title}</span>
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 font-semibold">
                              {n.severity}
                            </span>
                          </div>
                          <p className="text-[11px] text-chalk-line/70">{n.explanation}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-green-400">Zero critical single points of failure detected.</p>
                  )}
                </div>

                {/* Security Violations */}
                <div className="p-3 rounded border border-amber-500/30 bg-amber-950/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-amber-400 uppercase tracking-wide">
                      🛡️ Security Boundary Audit ({analysis.security_violations?.length || 0})
                    </span>
                  </div>
                  {analysis.security_violations?.length > 0 ? (
                    <div className="space-y-2 mt-2">
                      {analysis.security_violations.map((v: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-2 rounded bg-[#0A1624] border border-amber-500/20 flex flex-col gap-1 cursor-pointer hover:border-amber-400"
                          onClick={() => onHighlightNodes && onHighlightNodes([v.node_id])}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-chalk-line">{v.title}</span>
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                              {v.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-chalk-line/70">{v.explanation}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-green-400">All security boundaries & isolation layers are intact.</p>
                  )}
                </div>

                {/* AI Recommendations */}
                <div className="p-3 rounded border border-chalk-line/15 bg-[#081524]">
                  <span className="font-bold text-brass uppercase tracking-wide">
                    💡 Actionable Recommendations ({analysis.recommendations?.length || 0})
                  </span>
                  <div className="space-y-2 mt-3">
                    {analysis.recommendations?.map((r: any) => (
                      <div key={r.id} className="p-2.5 rounded bg-[#0A1624] border border-chalk-line/10 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-signal-cyan">{r.title}</span>
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-chalk-line/10 text-chalk-line/70">
                            {r.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-chalk-line/70">{r.description}</p>
                        <p className="text-[11px] text-brass/90 pt-1">
                          <strong className="text-brass">Fix:</strong> {r.actionable_step}
                        </p>
                        {r.auto_fix_patch && onApplyPatch && (
                          <button
                            type="button"
                            data-testid={`apply-fix-${r.id || r.auto_fix_patch.type}`}
                            onClick={() => onApplyPatch(r.auto_fix_patch, r)}
                            className="mt-2 w-full py-1.5 px-3 bg-brass/15 hover:bg-brass hover:text-blueprint-ink border border-brass/50 text-brass text-[10px] uppercase font-bold tracking-wider rounded transition-all flex items-center justify-center gap-1.5 shadow-[0_0_10px_rgba(201,154,82,0.15)]"
                          >
                            <span>⚡</span> Apply Recommended Fix
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </>
        )}

        {activeTab === 'chat' && (
          <div className="flex flex-col h-full space-y-3">
            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {chatHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-signal-cyan/15 border border-signal-cyan/30 text-signal-cyan ml-6'
                      : 'bg-[#081524] border border-chalk-line/15 text-chalk-line mr-6'
                  }`}
                >
                  <p className="whitespace-pre-line text-[11px]">{msg.text}</p>
                </div>
              ))}
              {loading && (
                <div className="p-3 rounded-lg bg-[#081524] border border-chalk-line/15 text-chalk-line/50 text-[11px] flex items-center gap-2">
                  <span className="animate-spin">✦</span> Analyzing graph topology & calculating response...
                </div>
              )}
            </div>

            {/* Quick Suggestions */}
            <div className="flex flex-wrap gap-1.5 pt-2">
              {[
                'Where are single points of failure?',
                'Audit security boundaries',
                'Identify throughput bottlenecks',
                'Suggest architecture fixes',
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setChatQuery(q)
                  }}
                  className="px-2 py-1 rounded bg-[#081524] border border-chalk-line/15 text-[10px] text-chalk-line/70 hover:text-signal-cyan hover:border-signal-cyan transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input form */}
            <form onSubmit={handleSendChat} className="flex gap-2 pt-2 border-t border-chalk-line/15">
              <input
                type="text"
                value={chatQuery}
                onChange={(e) => setChatQuery(e.target.value)}
                placeholder="Ask about this 3D architecture..."
                className="flex-1 px-3 py-2 rounded bg-[#081524] border border-chalk-line/20 text-chalk-line focus:outline-none focus:border-signal-cyan text-xs"
              />
              <button
                type="submit"
                disabled={loading || !chatQuery.trim()}
                className="px-4 py-2 rounded bg-signal-cyan text-[#07121E] font-bold hover:bg-[#3ca4af] disabled:opacity-50 transition-colors uppercase tracking-wider text-xs"
              >
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
