import React from 'react'

interface SceneBuilderPreviewProps {
  className?: string
  stageCount?: number
}

export const SceneBuilderPreview: React.FC<SceneBuilderPreviewProps> = ({
  className = '',
  stageCount = 4,
}) => {
  return (
    <div
      className={`rounded-lg border border-chalk-line/15 bg-blueprint-ink/80 p-4 shadow-xl select-none ${className}`}
      data-testid="scene-builder-preview"
    >
      <div className="flex items-center justify-between border-b border-chalk-line/10 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-signal-cyan animate-pulse" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/80 font-bold">
            Scene Builder Preview
          </span>
        </div>
        <span className="font-mono text-[9px] text-brass uppercase font-semibold">
          {stageCount} Stages Active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-2">
          {Array.from({ length: stageCount }).map((_, i) => (
            <div
              key={i}
              className={`p-2 rounded border text-xs font-mono transition-colors ${
                i === 0
                  ? 'border-signal-cyan/60 bg-signal-cyan/10 text-signal-cyan font-bold'
                  : 'border-chalk-line/10 bg-blueprint-ink/40 text-chalk-line/60'
              }`}
            >
              0{i + 1} Stage {i === 0 ? 'Gateway Ingress' : `Service ${i}`}
            </div>
          ))}
        </div>

        <div className="md:col-span-2 rounded border border-chalk-line/10 bg-[#050C14] h-32 flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(#4CB8C4_1px,transparent_1px)] [background-size:16px_16px] opacity-20" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/40 z-10">
            Interactive CAD Viewport
          </span>
        </div>
      </div>
    </div>
  )
}

export default SceneBuilderPreview
