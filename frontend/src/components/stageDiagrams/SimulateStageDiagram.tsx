/**
 * SimulateStageDiagram.tsx — Stage 03 Diagram: SPOF Pulse & Retry Reroute
 * ─────────────────────────────────────────────────────────────────
 * Renders an active resilience and chaos injection topology diagram:
 * SPOF pulse warning on failed node, with automatic retry queue rerouting.
 * Animates ONCE on stage activation using GSAP power2.out (400-1200ms).
 * prefers-reduced-motion renders the final state immediately.
 */

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

interface StageDiagramProps {
  isActive: boolean
  reducedMotion: boolean
}

export function SimulateStageDiagram({ isActive, reducedMotion }: StageDiagramProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const hasAnimatedRef = useRef<boolean>(false)

  useEffect(() => {
    if (reducedMotion || !isActive || hasAnimatedRef.current) return
    hasAnimatedRef.current = true

    const ctx = gsap.context(() => {
      // SPOF alert badge entrance
      gsap.from('.spof-badge', {
        scale: 0.8,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
      })

      // Continuous SPOF radar pulse
      gsap.to('.spof-pulse', {
        scale: 1.8,
        opacity: 0,
        transformOrigin: 'center center',
        repeat: -1,
        duration: 1.2,
        ease: 'power2.out',
      })

      // Reroute retry queue path animation
      gsap.from('.retry-queue-path', {
        strokeDashoffset: 120,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        delay: 0.2,
      })

      // Buffer node entrance
      gsap.from('.buffer-node', {
        y: 6,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
        delay: 0.35,
      })
    }, svgRef)

    return () => ctx.revert()
  }, [isActive, reducedMotion])

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 380 150"
      className="w-full h-auto max-h-[160px] md:max-h-[180px] overflow-hidden select-none"
      fill="none"
      role="img"
      aria-label="Step 3: Resilience SPOF detection and retry queue diagram"
      data-testid="diagram-simulate"
    >
      {/* Background blueprint frame */}
      <rect
        x="6"
        y="6"
        width="368"
        height="138"
        rx="2"
        fill="#0E2238"
        stroke="#30465C"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      {/* Upstream healthy conduit */}
      <line x1="30" y1="75" x2="135" y2="75" stroke="#4CB8C4" strokeWidth="2" />
      <circle cx="30" cy="75" r="10" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2" />
      <text x="30" y="100" fill="#4CB8C4" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
        INGRESS
      </text>

      {/* Severed link to failed node */}
      <line x1="165" y1="75" x2="230" y2="75" stroke="#C9D6E3" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.4" />

      {/* SPOF Node at (150, 75) */}
      <g>
        {/* Radar Pulse Ring */}
        <circle
          className="spof-pulse"
          cx="150"
          cy="75"
          r="16"
          fill="none"
          stroke="#A67C3D"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        {/* Failed Core */}
        <circle cx="150" cy="75" r="13" fill="#0E2238" stroke="#A67C3D" strokeWidth="2" />
        <text x="150" y="79" fill="#A67C3D" fontSize="11" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          !
        </text>

        {/* SPOF Alert Badge */}
        <g className="spof-badge">
          <rect
            x="96"
            y="30"
            width="108"
            height="18"
            rx="2"
            fill="#A67C3D"
            fillOpacity="0.2"
            stroke="#A67C3D"
            strokeWidth="1"
          />
          <text x="150" y="42" fill="#A67C3D" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
            SPOF FAILURE (500ms)
          </text>
        </g>
      </g>

      {/* Alternate Retry Queue Reroute Conduit */}
      <path
        className="retry-queue-path"
        d="M 90 75 C 120 128, 175 135, 225 120 C 265 105, 280 75, 330 75"
        stroke="#6E8B5C"
        strokeWidth="2.5"
        strokeDasharray="6 4"
      />

      {/* Retry Queue Buffer Node at (225, 120) */}
      <g className="buffer-node">
        <rect
          x="185"
          y="110"
          width="80"
          height="20"
          rx="2"
          fill="#0E2238"
          stroke="#6E8B5C"
          strokeWidth="1.5"
        />
        <text x="225" y="123" fill="#6E8B5C" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          BUFFER: 2.4k/s
        </text>
      </g>

      {/* Downstream Recovered Node at (340, 75) */}
      <g>
        <circle cx="340" cy="75" r="13" fill="#0E2238" stroke="#6E8B5C" strokeWidth="2" />
        <circle cx="340" cy="75" r="5" fill="#6E8B5C" />
        <text x="340" y="100" fill="#6E8B5C" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          RECOVERED
        </text>
      </g>
    </svg>
  )
}
