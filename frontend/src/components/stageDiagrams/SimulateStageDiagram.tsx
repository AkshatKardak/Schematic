/**
 * SimulateStageDiagram.tsx — Real-Life Example: Black Friday Outage & Auto-Failover
 * ─────────────────────────────────────────────────────────────────
 * Real-world incident: Stripe US-East-1 504 Timeout -> Circuit Breaker trips ->
 * Reroutes to Backup Gateway & Kafka DLQ Buffer (14,200 orders saved).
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
        strokeDashoffset: 140,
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
      viewBox="0 0 460 160"
      className="w-full h-auto max-h-[170px] md:max-h-[190px] overflow-hidden select-none"
      fill="none"
      role="img"
      aria-label="Real-Life Example: Black Friday Surge and Auto-Failover Resilience"
      data-testid="diagram-simulate"
    >
      {/* Background blueprint frame */}
      <rect
        x="6"
        y="6"
        width="448"
        height="148"
        rx="2"
        fill="#0E2238"
        stroke="#30465C"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      {/* Upstream healthy ingress */}
      <line x1="30" y1="75" x2="145" y2="75" stroke="#4CB8C4" strokeWidth="2" />
      <circle cx="30" cy="75" r="12" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2" />
      <text x="30" y="98" fill="#4CB8C4" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
        TRAFFIC INGRESS
      </text>
      <text x="30" y="108" fill="#C9D6E3" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
        10,000 req/s Surge
      </text>

      {/* Severed link to failed node */}
      <line x1="175" y1="75" x2="250" y2="75" stroke="#C9D6E3" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.4" />

      {/* SPOF Node at (160, 75): Primary Stripe Gateway Failing */}
      <g>
        {/* Radar Pulse Ring */}
        <circle
          className="spof-pulse"
          cx="160"
          cy="75"
          r="16"
          fill="none"
          stroke="#A67C3D"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        {/* Failed Core */}
        <circle cx="160" cy="75" r="14" fill="#0E2238" stroke="#A67C3D" strokeWidth="2" />
        <text x="160" y="79" fill="#A67C3D" fontSize="11" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          !
        </text>

        {/* SPOF Alert Badge */}
        <g className="spof-badge">
          <rect
            x="95"
            y="26"
            width="130"
            height="18"
            rx="2"
            fill="#A67C3D"
            fillOpacity="0.2"
            stroke="#A67C3D"
            strokeWidth="1"
          />
          <text x="160" y="38" fill="#A67C3D" fontSize="7" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
            STRIPE US-EAST-1 (504 TIMEOUT)
          </text>
        </g>
      </g>

      {/* Circuit Breaker & Alternate Retry Queue Conduit */}
      <path
        className="retry-queue-path"
        d="M 90 75 C 120 130, 180 135, 240 120 C 300 105, 330 75, 410 75"
        stroke="#6E8B5C"
        strokeWidth="2.5"
        strokeDasharray="6 4"
      />

      {/* Kafka DLQ Buffer Node at (240, 120) */}
      <g className="buffer-node">
        <rect
          x="185"
          y="108"
          width="110"
          height="24"
          rx="2"
          fill="#0E2238"
          stroke="#6E8B5C"
          strokeWidth="1.5"
        />
        <text x="240" y="120" fill="#6E8B5C" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          KAFKA DLQ BUFFER
        </text>
        <text x="240" y="128" fill="#C9D6E3" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
          14,200 Orders Buffered
        </text>
      </g>

      {/* Downstream Recovered Node at (410, 75): Secondary Gateway */}
      <g>
        <circle cx="410" cy="75" r="14" fill="#0E2238" stroke="#6E8B5C" strokeWidth="2" />
        <circle cx="410" cy="75" r="5" fill="#6E8B5C" />
        <text x="410" y="98" fill="#6E8B5C" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          ADYEN BACKUP GW
        </text>
        <text x="410" y="108" fill="#C9D6E3" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
          0 Transactions Lost
        </text>
      </g>

      {/* Resolution Telemetry Badge */}
      <rect x="270" y="26" width="168" height="18" rx="2" fill="#6E8B5C" fillOpacity="0.15" stroke="#6E8B5C" strokeWidth="1" />
      <text x="354" y="38" fill="#6E8B5C" fontSize="7" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
        CIRCUIT BREAKER OPEN // AUTO-HEALED
      </text>
    </svg>
  )
}
