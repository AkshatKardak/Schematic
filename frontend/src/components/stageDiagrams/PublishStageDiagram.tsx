/**
 * PublishStageDiagram.tsx — Stage 04 Diagram: Embed Window & Retention Sparkline
 * ─────────────────────────────────────────────────────────────────
 * Renders an interactive 1-click embed window frame with direct share link
 * and an engagement sparkline chart tracking user completion.
 * Animates ONCE on stage activation using GSAP power2.out (400-1200ms).
 * prefers-reduced-motion renders the final state immediately.
 */

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

interface StageDiagramProps {
  isActive: boolean
  reducedMotion: boolean
}

export function PublishStageDiagram({ isActive, reducedMotion }: StageDiagramProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const hasAnimatedRef = useRef<boolean>(false)

  useEffect(() => {
    if (reducedMotion || !isActive || hasAnimatedRef.current) return
    hasAnimatedRef.current = true

    const ctx = gsap.context(() => {
      // Draw sparkline curve
      gsap.fromTo(
        '.sparkline-poly',
        { strokeDashoffset: 400 },
        { strokeDashoffset: 0, duration: 0.7, ease: 'power2.out' }
      )

      // Area fill underneath
      gsap.from('.sparkline-fill', {
        opacity: 0,
        duration: 0.6,
        ease: 'power2.out',
        delay: 0.2,
      })

      // Key milestone data dots
      gsap.from('.sparkline-dot', {
        scale: 0,
        opacity: 0,
        transformOrigin: 'center center',
        duration: 0.4,
        stagger: 0.1,
        ease: 'power2.out',
        delay: 0.3,
      })

      // Embed status badge
      gsap.from('.embed-pill', {
        scale: 0.85,
        opacity: 0,
        duration: 0.4,
        ease: 'power2.out',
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
      aria-label="Step 4: Embed window and audience engagement sparkline diagram"
      data-testid="diagram-publish"
    >
      {/* Outer Embed Frame */}
      <rect
        x="6"
        y="6"
        width="368"
        height="138"
        rx="2"
        fill="#0E2238"
        stroke="#4CB8C4"
        strokeWidth="1.5"
      />

      {/* Browser / Iframe Top Chrome Bar */}
      <rect x="6" y="6" width="368" height="24" rx="2" fill="#142C44" stroke="#30465C" strokeWidth="1" />
      <circle cx="20" cy="18" r="3" fill="#A67C3D" />
      <circle cx="30" cy="18" r="3" fill="#4CB8C4" />
      <circle cx="40" cy="18" r="3" fill="#6E8B5C" />

      {/* Share Link URL Input Bar */}
      <rect x="52" y="11" width="222" height="14" rx="2" fill="#0E2238" stroke="#30465C" strokeWidth="1" />
      <text x="60" y="21" fill="#C9D6E3" fontSize="8" fontFamily="monospace">
        https://schematic.live/embed/scene_482
      </text>

      {/* Embed Ready Status Badge */}
      <g className="embed-pill">
        <rect
          x="280"
          y="11"
          width="86"
          height="14"
          rx="2"
          fill="#6E8B5C"
          fillOpacity="0.2"
          stroke="#6E8B5C"
          strokeWidth="1"
        />
        <text
          x="323"
          y="21"
          fill="#6E8B5C"
          fontSize="7"
          fontFamily="monospace"
          textAnchor="middle"
          fontWeight="bold"
        >
          EMBED ACTIVE
        </text>
      </g>

      {/* Engagement Telemetry Sparkline Chart */}
      <g className="sparkline-chart">
        {/* Shaded Area */}
        <polygon
          className="sparkline-fill"
          points="25,120 75,95 140,102 210,72 275,76 345,46 345,120 25,120"
          fill="#4CB8C4"
          fillOpacity="0.1"
        />

        {/* Sparkline Path */}
        <polyline
          className="sparkline-poly"
          points="25,120 75,95 140,102 210,72 275,76 345,46"
          stroke="#4CB8C4"
          strokeWidth="2"
          strokeDasharray="400"
          strokeDashoffset="0"
        />

        {/* Key Milestone Dots */}
        <circle className="sparkline-dot" cx="75" cy="95" r="3" fill="#4CB8C4" />
        <circle className="sparkline-dot" cx="210" cy="72" r="3" fill="#4CB8C4" />
        <circle
          className="sparkline-dot"
          cx="345"
          cy="46"
          r="4.5"
          fill="#6E8B5C"
          stroke="#0E2238"
          strokeWidth="1.5"
        />

        {/* Stage Milestone Labels */}
        <text x="25" y="132" fill="#C9D6E3" fontSize="7.5" fontFamily="monospace">
          STG 01 (100%)
        </text>
        <text x="175" y="132" fill="#C9D6E3" fontSize="7.5" fontFamily="monospace">
          STG 02–03 (94%)
        </text>
        <text x="270" y="132" fill="#6E8B5C" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
          COMPLETION: 87.4%
        </text>
      </g>
    </svg>
  )
}
