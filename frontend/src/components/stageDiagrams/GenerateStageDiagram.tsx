/**
 * GenerateStageDiagram.tsx — Real-Life Example: Cloud K8s & Redis Microservices
 * ─────────────────────────────────────────────────────────────────
 * Real-world architecture: Cloudflare Edge -> AWS ALB -> K8s Service Pods ->
 * Redis Cache -> Multi-AZ Aurora DB.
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
        { strokeDashoffset: 560 },
        { strokeDashoffset: 0, duration: 0.8, ease: 'power2.out' }
      )

      // Nodes assemble in along spline
      gsap.from('.topology-node', {
        scale: 0,
        opacity: 0,
        transformOrigin: 'center center',
        duration: 0.5,
        stagger: 0.1,
        ease: 'power2.out',
        delay: 0.25,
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
      aria-label="Real-Life Example: Automated 3D Cloud Topology Assembly"
      data-testid="diagram-generate"
    >
      {/* Background blueprint coordinate grid */}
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
      <line x1="20" y1="80" x2="440" y2="80" stroke="#30465C" strokeWidth="1" strokeDasharray="2 4" opacity="0.35" />
      <line x1="120" y1="20" x2="120" y2="140" stroke="#30465C" strokeWidth="1" strokeDasharray="2 4" opacity="0.2" />
      <line x1="230" y1="20" x2="230" y2="140" stroke="#30465C" strokeWidth="1" strokeDasharray="2 4" opacity="0.2" />
      <line x1="340" y1="20" x2="340" y2="140" stroke="#30465C" strokeWidth="1" strokeDasharray="2 4" opacity="0.2" />

      {/* Trajectory Guide */}
      <path
        d="M 35 105 C 80 30, 130 135, 215 65 C 275 10, 340 125, 420 80"
        stroke="#30465C"
        strokeWidth="1.5"
      />

      {/* Catmull-Rom Parametric Spline (Brass Accent) */}
      <path
        className="spline-path"
        d="M 35 105 C 80 30, 130 135, 215 65 C 275 10, 340 125, 420 80"
        stroke="#A67C3D"
        strokeWidth="2.5"
        strokeDasharray="560"
        strokeDashoffset="0"
      />

      {/* Node 1: Cloudflare Edge CDN (35, 105) */}
      <g className="topology-node">
        <circle cx="35" cy="105" r="15" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2" />
        <circle cx="35" cy="105" r="5" fill="#4CB8C4" />
        <text x="35" y="132" fill="#4CB8C4" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          CLOUDFLARE EDGE
        </text>
        <text x="35" y="142" fill="#C9D6E3" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
          Anycast CDN :443
        </text>
      </g>

      {/* Node 2: AWS ALB / K8s Ingress (130, 90) */}
      <g className="topology-node">
        <circle cx="130" cy="90" r="15" fill="#0E2238" stroke="#A67C3D" strokeWidth="2" />
        <circle cx="130" cy="90" r="5" fill="#A67C3D" />
        <text x="130" y="120" fill="#A67C3D" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          K8S INGRESS
        </text>
        <text x="130" y="130" fill="#C9D6E3" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
          AWS ALB / TLS
        </text>
      </g>

      {/* Node 3: Microservice Cluster (220, 62) */}
      <g className="topology-node">
        <circle cx="220" cy="62" r="16" fill="#0E2238" stroke="#4CB8C4" strokeWidth="2.5" />
        <circle cx="220" cy="62" r="6" fill="#4CB8C4" />
        <text x="220" y="36" fill="#4CB8C4" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          ORDER PODS (x6)
        </text>
        <text x="220" y="46" fill="#C9D6E3" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
          gRPC :50051
        </text>
      </g>

      {/* Node 4: Redis Cache (325, 100) */}
      <g className="topology-node">
        <circle cx="325" cy="100" r="14" fill="#0E2238" stroke="#A67C3D" strokeWidth="2" />
        <circle cx="325" cy="100" r="5" fill="#A67C3D" />
        <text x="325" y="128" fill="#A67C3D" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          REDIS CACHE
        </text>
        <text x="325" y="138" fill="#C9D6E3" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
          In-Memory :6379
        </text>
      </g>

      {/* Node 5: AWS Aurora Multi-AZ DB (420, 80) */}
      <g className="topology-node">
        <circle cx="420" cy="80" r="15" fill="#0E2238" stroke="#6E8B5C" strokeWidth="2" />
        <circle cx="420" cy="80" r="5" fill="#6E8B5C" />
        <text x="420" y="110" fill="#6E8B5C" fontSize="7.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
          AURORA DB
        </text>
        <text x="420" y="120" fill="#C9D6E3" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
          Multi-AZ Replica
        </text>
      </g>
    </svg>
  )
}
