import React from 'react'

export interface HierarchyNode {
  id: string
  label: string
  type: string
  children?: HierarchyNode[]
}

interface HierarchyProps {
  className?: string
  nodes?: HierarchyNode[]
  selectedId?: string
  onSelectNode?: (id: string) => void
}

export const Hierarchy: React.FC<HierarchyProps> = ({
  className = '',
  nodes = [],
  selectedId,
  onSelectNode,
}) => {
  return (
    <div
      className={`rounded-lg border border-chalk-line/15 bg-[#091522] p-3 shadow-md ${className}`}
      data-testid="editor-hierarchy"
    >
      <div className="font-mono text-[10px] uppercase tracking-widest text-chalk-line/60 font-semibold mb-2 flex items-center justify-between border-b border-chalk-line/10 pb-1.5">
        <span>Scene Hierarchy</span>
        <span className="text-brass font-bold">{nodes.length} Items</span>
      </div>

      {nodes.length === 0 ? (
        <div className="py-6 text-center font-mono text-xs text-chalk-line/40">
          Scene is empty
        </div>
      ) : (
        <div className="space-y-1">
          {nodes.map((node) => (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelectNode?.(node.id)}
              className={`w-full text-left px-2 py-1.5 rounded font-mono text-xs flex items-center justify-between transition-colors ${
                selectedId === node.id
                  ? 'bg-signal-cyan/15 text-signal-cyan font-bold border border-signal-cyan/40'
                  : 'text-chalk-line/80 hover:bg-chalk-line/5'
              }`}
            >
              <span className="truncate">{node.label}</span>
              <span className="text-[9px] uppercase text-chalk-line/40 px-1 py-0.5 rounded bg-blueprint-ink/80">
                {node.type}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default Hierarchy
