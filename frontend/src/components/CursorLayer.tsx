import React from 'react'
import type { Collaborator } from '../hooks/useSceneCollaboration'

interface CursorLayerProps {
  collaborators: Collaborator[]
}

export const CursorLayer: React.FC<CursorLayerProps> = React.memo(({ collaborators }) => {
  if (!collaborators || collaborators.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {collaborators.map((c) => {
        if (!c.cursor) return null

        // Convert normalized or pixel cursor to viewport coordinates
        const left = c.cursor.x > 1 ? `${c.cursor.x}px` : `${(c.cursor.x * 0.5 + 0.5) * 100}%`
        const top = c.cursor.y > 1 ? `${c.cursor.y}px` : `${(-c.cursor.y * 0.5 + 0.5) * 100}%`

        return (
          <div
            key={c.user_id}
            style={{
              position: 'absolute',
              left,
              top,
              transform: 'translate(-2px, -2px)',
              transition: 'left 60ms linear, top 60ms linear',
            }}
            className="flex items-start gap-1.5"
          >
            {/* Precision Pointer SVG */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              style={{ filter: `drop-shadow(0 0 4px ${c.color})` }}
            >
              <path
                d="M1 1L6.5 14L8.5 8.5L14 6.5L1 1Z"
                fill={c.color}
                stroke="#060E18"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>

            {/* Avatar / Name Tag */}
            <div
              style={{ backgroundColor: `${c.color}22`, borderColor: `${c.color}66` }}
              className="rounded border px-2 py-0.5 font-mono text-[9px] font-semibold text-chalk-line shadow-md backdrop-blur-sm"
            >
              {c.name}
            </div>
          </div>
        )
      })}
    </div>
  )
})

CursorLayer.displayName = 'CursorLayer'
