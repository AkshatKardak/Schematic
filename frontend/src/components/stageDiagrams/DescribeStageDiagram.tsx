/**
 * DescribeStageDiagram.tsx — Real-Life Example: E-Commerce Checkout Pipeline
 * ─────────────────────────────────────────────────────────────────
 * Real-world architecture: Mobile/Web Client -> API Gateway & Auth ->
 * Stripe Payment Gateway -> Inventory DB & Kafka Event Stream.
 * Animates ONCE on stage activation using GSAP power2.out (400-1200ms).
 * prefers-reduced-motion renders the final state immediately.
 */

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

interface StageDiagramProps {
  isActive: boolean
  reducedMotion: boolean
}

export function DescribeStageDiagram({ isActive, reducedMotion }: StageDiagramProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const hasAnimatedRef = useRef<boolean>(false)

  useEffect(() => {
    if (reducedMotion || !isActive || hasAnimatedRef.current) return
    hasAnimatedRef.current = true

    const ctx = gsap.context(() => {
      // Caret pulse / typing effect
      gsap.to('.typing-caret', {
        opacity: 0,
        repeat: -1,
        yoyo: true,
        duration: 0.45,
        ease: 'power2.inOut',
      })

      // Animate AST tree nodes entering
      gsap.from('.ast-node', {
        opacity: 0,
        y: 8,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
      })

      // Animate AST connector lines
      gsap.from('.ast-conn', {
        opacity: 0,
        scaleX: 0,
        duration: 0.45,
        stagger: 0.1,
        ease: 'power2.out',
        delay: 0.15,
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
      aria-label="Real-Life Example: E-Commerce Checkout API Ingestion AST"
      data-testid="diagram-describe"
    >
      {/* Outer Industrial Terminal Frame */}
      <rect
        x="6"
        y="6"
        width="448"
        height="148"
        rx="2"
        fill="#0E2238"
        stroke="#30465C"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Terminal Title Bar */}
      <rect x="6" y="6" width="448" height="22" rx="2" fill="#142C44" stroke="#30465C" strokeWidth="1" />
      <circle cx="20" cy="17" r="3" fill="#A67C3D" />
      <circle cx="30" cy="17" r="3" fill="#4CB8C4" />
      <circle cx="40" cy="17" r="3" fill="#6E8B5C" />
      <text x="52" y="20.5" fill="#C9D6E3" fontSize="8" fontFamily="monospace" letterSpacing="0.8">
        REAL-WORLD SPEC INGESTION // E-COMMERCE CHECKOUT PIPELINE
      </text>

      {/* Shell Prompt Input Line */}
      <text x="16" y="44" fill="#A67C3D" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
        &gt; parse --spec &quot;POST /checkout -&gt; Auth0 -&gt; Stripe -&gt; PostgreSQL &amp; Kafka&quot;
      </text>
      {/* Typing Caret */}
      <rect
        className="typing-caret"
        x="424"
        y="35"
        width="5"
        height="11"
        fill="#4CB8C4"
      />

      {/* AST Extracted Hierarchy Box */}
      <rect
        x="16"
        y="54"
        width="428"
        height="88"
        rx="2"
        fill="#142C44"
        fillOpacity="0.4"
        stroke="#30465C"
        strokeWidth="1"
      />
      <text x="24" y="67" fill="#4CB8C4" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
        PARSED SYSTEM TOPOLOGY (4 MICROSERVICES · 3 RESILIENT CONDUITS)
      </text>

      {/* Node 1: Client Ingress */}
      <g className="ast-node">
        <rect x="22" y="74" width="92" height="56" rx="2" fill="#0E2238" stroke="#4CB8C4" strokeWidth="1.5" />
        <text x="28" y="89" fill="#4CB8C4" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
          01 CLIENT APP
        </text>
        <text x="28" y="103" fill="#C9D6E3" fontSize="7" fontFamily="monospace">
          iOS &amp; Web Store
        </text>
        <text x="28" y="117" fill="#4CB8C4" fontSize="6.5" fontFamily="monospace" opacity="0.8">
          POST /v1/checkout
        </text>
      </g>

      {/* Connector 1 */}
      <line
        className="ast-conn"
        x1="114"
        y1="102"
        x2="132"
        y2="102"
        stroke="#A67C3D"
        strokeWidth="1.5"
        strokeDasharray="2 2"
      />

      {/* Node 2: Gateway & Auth */}
      <g className="ast-node">
        <rect x="132" y="74" width="94" height="56" rx="2" fill="#0E2238" stroke="#A67C3D" strokeWidth="1.5" />
        <text x="138" y="89" fill="#A67C3D" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
          02 API GATEWAY
        </text>
        <text x="138" y="103" fill="#C9D6E3" fontSize="7" fontFamily="monospace">
          Cloudflare + Auth0
        </text>
        <text x="138" y="117" fill="#A67C3D" fontSize="6.5" fontFamily="monospace" opacity="0.8">
          JWT Bearer Auth
        </text>
      </g>

      {/* Connector 2 */}
      <line
        className="ast-conn"
        x1="226"
        y1="102"
        x2="244"
        y2="102"
        stroke="#4CB8C4"
        strokeWidth="1.5"
        strokeDasharray="2 2"
      />

      {/* Node 3: Stripe Payments */}
      <g className="ast-node">
        <rect x="244" y="74" width="94" height="56" rx="2" fill="#0E2238" stroke="#4CB8C4" strokeWidth="1.5" />
        <text x="250" y="89" fill="#4CB8C4" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
          03 PAYMENT SVC
        </text>
        <text x="250" y="103" fill="#C9D6E3" fontSize="7" fontFamily="monospace">
          Stripe Engine
        </text>
        <text x="250" y="117" fill="#4CB8C4" fontSize="6.5" fontFamily="monospace" opacity="0.8">
          Card Intent API
        </text>
      </g>

      {/* Connector 3 */}
      <line
        className="ast-conn"
        x1="338"
        y1="102"
        x2="356"
        y2="102"
        stroke="#6E8B5C"
        strokeWidth="1.5"
        strokeDasharray="2 2"
      />

      {/* Node 4: DB & Kafka Event */}
      <g className="ast-node">
        <rect x="356" y="74" width="82" height="56" rx="2" fill="#0E2238" stroke="#6E8B5C" strokeWidth="1.5" />
        <text x="362" y="89" fill="#6E8B5C" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
          04 DATASTORE
        </text>
        <text x="362" y="103" fill="#C9D6E3" fontSize="7" fontFamily="monospace">
          PostgreSQL DB
        </text>
        <text x="362" y="117" fill="#6E8B5C" fontSize="6.5" fontFamily="monospace" opacity="0.8">
          Kafka Event Log
        </text>
      </g>
    </svg>
  )
}
