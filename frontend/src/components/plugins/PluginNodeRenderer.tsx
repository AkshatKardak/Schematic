import React from 'react'

interface PluginNodeRendererProps {
  nodeType: string
  label: string
  color?: string
  data?: Record<string, any>
}

export const PluginNodeRenderer: React.FC<PluginNodeRendererProps> = React.memo(({
  nodeType,
  label,
  color = '#4CB8C4',
  data = {},
}) => {
  // Weather plugin node widget
  if (nodeType === 'weather_sensor' || nodeType === 'atmospheric_station') {
    return (
      <div
        style={{ borderColor: color, boxShadow: `0 0 12px ${color}33` }}
        className="rounded border bg-blueprint-ink/90 p-2.5 text-blueprint-paper backdrop-blur-md min-w-[140px]"
      >
        <div className="flex items-center justify-between font-mono text-[9px] text-chalk-line/60">
          <span>ENV SENSOR</span>
          <span className="h-1.5 w-1.5 rounded-full bg-signal-cyan animate-pulse" />
        </div>
        <p className="font-heading text-xs font-bold text-chalk-line mt-1">{label}</p>
        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-brass">
          <span>{data.temp || '24.2°C'}</span>
          <span>{data.humidity || '48% RH'}</span>
        </div>
      </div>
    )
  }

  // GitHub metrics stream node widget
  if (nodeType === 'github_repository' || nodeType === 'ci_cd_runner') {
    return (
      <div
        style={{ borderColor: color, boxShadow: `0 0 12px ${color}33` }}
        className="rounded border bg-blueprint-ink/90 p-2.5 text-blueprint-paper backdrop-blur-md min-w-[140px]"
      >
        <div className="flex items-center justify-between font-mono text-[9px] text-chalk-line/60">
          <span>GITHUB CI/CD</span>
          <span className="h-1.5 w-1.5 rounded-full bg-olive-success animate-pulse" />
        </div>
        <p className="font-heading text-xs font-bold text-chalk-line mt-1">{label}</p>
        <div className="mt-1.5 font-mono text-[9px] text-olive-success">
          <span>✓ Build Passed (14s)</span>
        </div>
      </div>
    )
  }

  // Crypto price oracle node widget
  if (nodeType === 'oracle_feed' || nodeType === 'liquidity_pool') {
    return (
      <div
        style={{ borderColor: color, boxShadow: `0 0 12px ${color}33` }}
        className="rounded border bg-blueprint-ink/90 p-2.5 text-blueprint-paper backdrop-blur-md min-w-[140px]"
      >
        <div className="flex items-center justify-between font-mono text-[9px] text-chalk-line/60">
          <span>ORACLE FEED</span>
          <span className="h-1.5 w-1.5 rounded-full bg-brass animate-pulse" />
        </div>
        <p className="font-heading text-xs font-bold text-chalk-line mt-1">{label}</p>
        <div className="mt-1.5 font-mono text-[10px] font-bold text-brass">
          <span>$64,280.00</span>
        </div>
      </div>
    )
  }

  // Standard fallback node card
  return (
    <div
      style={{ borderColor: color }}
      className="rounded border bg-blueprint-ink/80 p-2 font-mono text-xs text-chalk-line"
    >
      <span className="text-[9px] opacity-60 uppercase">{nodeType}</span>
      <p className="font-semibold">{label}</p>
    </div>
  )
})

PluginNodeRenderer.displayName = 'PluginNodeRenderer'
