/**
 * GenerateStageDiagram.tsx — Stage 02 Diagram: Catmull-Rom Topology Assembly
 * ─────────────────────────────────────────────────────────────────
 * Renders a 3D Catmull-Rom parametric vector spline with 4 nodes assembling
 * into architectural coordinates on stage activation.
 * Animates ONCE on stage activation using GSAP power2.out (400-1200ms).
 * prefers-reduced-motion renders the final state immediately.
 */

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

interface StageDiagramProps {
  isActive: boolean
  reducedMotion: boolean
}

export function GenerateStageDiagram({ isActive, reducedMotion }: StageDiagramProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const hasAnimatedRef = useRef<boolean>(false)

  useEffect(() => {
    if (reducedMotion || !isActive || hasAnimatedRef.current) return
    hasAnimatedRef.current = true

    const ctx = gsap.context(() => {
      // Draw spline curve in
      gsap.fromTo(
        '.spline-path',
        { strokeDashoffset: 520 },
        { strokeDashoffset: 0, duration: 0.8, ease: 'power2.out' }
      )

      // Nodes assemble in along spline
      gsap.from('.topology-node', {
        scale: 0,
        opacity: 0,
        transformOrigin: 'center center',
        duration: 0.5,
        stagger: 0.12,
        ease: 'power2.out',
        delay: 0.25,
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
      aria-label="Step 2: Catmull-Rom topology assembly diagram"
      data-testid="diagram-generate"
    >
      {/* Background blueprint coordinate grid */}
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
      <line x1="20" y1="75" x2="360" y2="75" stroke="#30465C" strokeWidth="1" strokeDasharray="2 4" opacity="0.35" />
      <line x1="110" y1="20" x2="110" y2="130" stroke="#30465C" strokeWidth="1" strokeDasharray="2 4" opacity="0.2" />
      <line x1="200" y1="20" x2="200" y2="130" stroke="#30465C" strokeWidth="1" strokeDasharray="2 4" opacity="0.2" />
      <line x1="290" y1="20" x2="290" y2="130" stroke="#30465C" strokeWidth="1" strokeDasharray="2 4" opacity="0.2" />

      {/* Background guide trajectory */}
      <path
        d="M 35 95 C 90 25, 140 125, 200 55 C 255 0, 305 110, 345 75"
        stroke="#30465C"
        strokeWidth="1.5"
      />

      {/* Catmull-Rom Parametric Spline (Brass Accent) */}
      <path
        className="spline-path"
        d="M 35 95 C 90 25, 140 125, 200 55 C 255 0, 305 110, 345 75"
        stroke="#A67C3D"
        strokeWidth="2.5"
        strokeDasharray="520"
        strokeDashoffset="0"
      />

      {/* Node 1: Ingress Gateway (40, 95) */}
      <g className="topology-node">
        <circle cx="35" cy="95" r="14" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2" />
        <circle cx="35" cy="95" r="5" fill="#4CB8C4" />
        <text x="35" y="122" fill="#4CB8C4" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          [01] INGRESS
        </text>
      </g>

      {/* Node 2: Auth Router (125, 82) */}
      <g className="topology-node">
        <circle cx="125" cy="82" r="14" fill="#0E2238" stroke="#A67C3D" strokeWidth="2" />
        <circle cx="125" cy="82" r="5" fill="#A67C3D" />
        <text x="125" y="110" fill="#A67C3D" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          [02] ROUTER
        </text>
      </g>

      {/* Node 3: Compute Cluster (200, 55) */}
      <g className="topology-node">
        <circle cx="200" cy="55" r="15" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2.5" />
        <circle cx="200" cy="55" r="6" fill="#4CB8C4" />
        <text x="200" y="32" fill="#4CB8C4" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          [03] CLUSTER
        </text>
      </g>

      {/* Node 4: Distributed DB (345, 75) */}
      <g className="topology-node">
        <circle cx="345" cy="75" r="14" fill="#0E2238" stroke="#6E8B5C" strokeWidth="2" />
        <circle cx="345" cy="75" r="5" fill="#6E8B5C" />
        <text x="345" y="104" fill="#6E8B5C" fontSize="8" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          [04] REPLICA
        </text>
      </g>
    </svg>
  )
}
