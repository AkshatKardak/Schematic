/**
 * Minimap.tsx — Top-Down Orthographic CAD Minimap
 * ───────────────────────────────────────────────
 * Renders a lightweight 2D top-down view of all nodes and connections.
 * Shows active selection and camera focus, clickable to jump selection.
 */

import React, { useMemo } from 'react'

interface MinimapProps {
  positions: [number, number, number][]
  stages: { id?: string; title: string; color?: string }[]
  activeIdx: number
  onSelectStage: (idx: number) => void
  connections?: { fromIdx: number; toIdx: number }[]
  className?: string
}

export const Minimap: React.FC<MinimapProps> = ({
  positions,
  stages,
  activeIdx,
  onSelectStage,
  connections = [],
  className = '',
}) => {
  // Normalize node 3D coordinates (x and z) to fit within 120x80 SVG
  const normalizedNodes = useMemo(() => {
    if (!positions || positions.length === 0) return []

    let minX = Infinity, maxX = -Infinity
    let minZ = Infinity, maxZ = -Infinity

    for (const [x, , z] of positions) {
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (z < minZ) minZ = z
      if (z > maxZ) maxZ = z
    }

    const spanX = Math.max(maxX - minX, 1)
    const spanZ = Math.max(maxZ - minZ, 1)

    // Map to padding 12..108 in X, 12..68 in Y
    return positions.map(([x, , z], idx) => {
      const nx = 12 + ((x - minX) / spanX) * 96
      const ny = 12 + ((z - minZ) / spanZ) * 56
      return {
        idx,
        x: nx,
        y: ny,
        title: stages[idx]?.title || `Stage ${idx + 1}`,
        color: stages[idx]?.color || '#4CB8C4',
      }
    })
  }, [positions, stages])

  if (normalizedNodes.length === 0) return null

  return (
    <div
      className={`rounded-sm border border-chalk-line/20 bg-[#071322]/95 shadow-xl p-2 select-none z-20 ${className}`}
      data-testid="studio-minimap"
      role="region"
      aria-label="Scene Top-Down Minimap"
    >
      <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-widest text-chalk-line/50 border-b border-chalk-line/10 pb-1 mb-1.5">
        <span>MINIMAP [XZ]</span>
        <span className="text-brass font-bold">0{activeIdx + 1}</span>
      </div>

      <svg viewBox="0 0 120 80" className="w-28 h-20 overflow-visible" role="img" aria-label="Minimap diagram">
        {/* Background coordinate grid lines */}
        <line x1="60" y1="0" x2="60" y2="80" stroke="#1B334B" strokeWidth="0.5" strokeDasharray="2 2" />
        <line x1="0" y1="40" x2="120" y2="40" stroke="#1B334B" strokeWidth="0.5" strokeDasharray="2 2" />

        {/* Conduit lines */}
        {connections.map((c, i) => {
          const n1 = normalizedNodes[c.fromIdx]
          const n2 = normalizedNodes[c.toIdx]
          if (!n1 || !n2) return null
          const isConnectedToActive = c.fromIdx === activeIdx || c.toIdx === activeIdx
          return (
            <line
              key={`mm-conn-${i}`}
              x1={n1.x}
              y1={n1.y}
              x2={n2.x}
              y2={n2.y}
              stroke={isConnectedToActive ? '#4CB8C4' : '#1F3A56'}
              strokeWidth={isConnectedToActive ? 1.5 : 0.8}
            />
          )
        })}

        {/* Node dots */}
        {normalizedNodes.map((n) => {
          const isSelected = n.idx === activeIdx
          return (
            <g
              key={`mm-node-${n.idx}`}
              onClick={() => onSelectStage(n.idx)}
              className="cursor-pointer group"
            >
              {isSelected && (
                <circle
                  cx={n.x}
                  cy={n.y}
                  r="7"
                  fill="none"
                  stroke="#4CB8C4"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  className="animate-pulse"
                />
              )}
              <circle
                cx={n.x}
                cy={n.y}
                r={isSelected ? 4 : 2.5}
                fill={isSelected ? '#4CB8C4' : n.color || '#C9D6E3'}
                stroke="#071322"
                strokeWidth="0.8"
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
export default Minimap
