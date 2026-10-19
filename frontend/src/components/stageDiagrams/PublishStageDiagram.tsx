/**
 * PublishStageDiagram.tsx — Real-Life Example: 3D Embed in Developer Docs
 * ─────────────────────────────────────────────────────────────────
 * Real-world embed: Interactive 3D living explainer embedded in Notion/Confluence
 * documentation with live developer completion and engagement analytics.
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
        { strokeDashoffset: 440 },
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
      viewBox="0 0 460 160"
      className="w-full h-auto max-h-[170px] md:max-h-[190px] overflow-hidden select-none"
      fill="none"
      role="img"
      aria-label="Real-Life Example: Interactive 3D Embed in Developer Documentation"
      data-testid="diagram-publish"
    >
      {/* Outer Embed Frame */}
      <rect
        x="6"
        y="6"
        width="448"
        height="148"
        rx="2"
        fill="#0E2238"
        stroke="#4CB8C4"
        strokeWidth="1.5"
      />

      {/* Browser / Iframe Top Chrome Bar */}
      <rect x="6" y="6" width="448" height="24" rx="2" fill="#142C44" stroke="#30465C" strokeWidth="1" />
      <circle cx="20" cy="18" r="3" fill="#A67C3D" />
      <circle cx="30" cy="18" r="3" fill="#4CB8C4" />
      <circle cx="40" cy="18" r="3" fill="#6E8B5C" />

      {/* Share Link URL Input Bar */}
      <rect x="52" y="11" width="260" height="14" rx="2" fill="#0E2238" stroke="#30465C" strokeWidth="1" />
      <text x="60" y="21" fill="#C9D6E3" fontSize="7.5" fontFamily="monospace">
        https://docs.company.internal/architecture/checkout-v2
      </text>

      {/* Embed Ready Status Badge */}
      <g className="embed-pill">
        <rect
          x="320"
          y="11"
          width="124"
          height="14"
          rx="2"
          fill="#6E8B5C"
          fillOpacity="0.2"
          stroke="#6E8B5C"
          strokeWidth="1"
        />
        <text
          x="382"
          y="21"
          fill="#6E8B5C"
          fontSize="7"
          fontFamily="monospace"
          textAnchor="middle"
          fontWeight="bold"
        >
          NOTION / IFRAME READY
        </text>
      </g>

      {/* 3D Viewport Simulation Controls Bar */}
      <rect x="18" y="36" width="424" height="20" rx="2" fill="#142C44" fillOpacity="0.6" stroke="#30465C" strokeWidth="1" />
      <text x="26" y="49" fill="#A67C3D" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
        3D SPATIAL CANVAS
      </text>
      <text x="135" y="49" fill="#C9D6E3" fontSize="7" fontFamily="monospace">
        [ CAMERA: ORBIT / PAN / PINPOINT NODE TELEMETRY ]
      </text>
      <text x="350" y="49" fill="#4CB8C4" fontSize="7" fontFamily="monospace" fontWeight="bold">
        60 FPS WEBGL
      </text>

      {/* Engagement Telemetry Sparkline Chart */}
      <g className="sparkline-chart">
        {/* Shaded Area */}
        <polygon
          className="sparkline-fill"
          points="25,130 85,108 160,114 240,84 320,88 420,58 420,130 25,130"
          fill="#4CB8C4"
          fillOpacity="0.1"
        />

        {/* Sparkline Path */}
        <polyline
          className="sparkline-poly"
          points="25,130 85,108 160,114 240,84 320,88 420,58"
          stroke="#4CB8C4"
          strokeWidth="2"
          strokeDasharray="440"
          strokeDashoffset="0"
        />

        {/* Key Milestone Dots */}
        <circle className="sparkline-dot" cx="85" cy="108" r="3" fill="#4CB8C4" />
        <circle className="sparkline-dot" cx="240" cy="84" r="3" fill="#4CB8C4" />
        <circle
          className="sparkline-dot"
          cx="420"
          cy="58"
          r="4.5"
          fill="#6E8B5C"
          stroke="#0E2238"
          strokeWidth="1.5"
        />

        {/* Stage Milestone Labels */}
        <text x="25" y="142" fill="#C9D6E3" fontSize="7.5" fontFamily="monospace">
          1.4k Eng Onboarded
        </text>
        <text x="190" y="142" fill="#C9D6E3" fontSize="7.5" fontFamily="monospace">
          Avg Session: 4m 12s
        </text>
        <text x="315" y="142" fill="#6E8B5C" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
          COMPLETION: 89.6%
        </text>
      </g>
    </svg>
  )
}
