/**
 * DescribeStageDiagram.tsx — Stage 01 Diagram: Prompt -> AST Extraction
 * ─────────────────────────────────────────────────────────────────
 * Renders an engineered prompt input terminal with a typing caret,
 * parsing into a structured Docs-as-Code AST tree.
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
        stagger: 0.12,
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
      viewBox="0 0 380 150"
      className="w-full h-auto max-h-[160px] md:max-h-[180px] overflow-hidden select-none"
      fill="none"
      role="img"
      aria-label="Step 1: Prompt to AST Extraction diagram"
      data-testid="diagram-describe"
    >
      {/* Outer Industrial Terminal Frame */}
      <rect
        x="6"
        y="6"
        width="368"
        height="138"
        rx="2"
        fill="#0E2238"
        stroke="#30465C"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Terminal Title Bar */}
      <rect x="6" y="6" width="368" height="22" rx="2" fill="#142C44" stroke="#30465C" strokeWidth="1" />
      <circle cx="20" cy="17" r="3" fill="#A67C3D" />
      <circle cx="30" cy="17" r="3" fill="#4CB8C4" />
      <circle cx="40" cy="17" r="3" fill="#6E8B5C" />
      <text x="52" y="20.5" fill="#C9D6E3" fontSize="8" fontFamily="monospace" letterSpacing="0.8">
        PROMPT INGESTION // DOCS-AS-CODE AST
      </text>

      {/* Shell Prompt Input Line */}
      <text x="18" y="44" fill="#A67C3D" fontSize="9" fontFamily="monospace" fontWeight="bold">
        &gt; parse --spec &quot;api-gw -&gt; stock-svc -&gt; postgres&quot;
      </text>
      {/* Typing Caret */}
      <rect
        className="typing-caret"
        x="332"
        y="35"
        width="5"
        height="11"
        fill="#4CB8C4"
      />

      {/* AST Extracted Hierarchy Box */}
      <rect
        x="18"
        y="55"
        width="344"
        height="78"
        rx="2"
        fill="#142C44"
        fillOpacity="0.45"
        stroke="#30465C"
        strokeWidth="1"
      />
      <text x="26" y="68" fill="#4CB8C4" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
        SYNTAX AST TREE (3 ATOMIC NODES, 2 CONDUITS)
      </text>

      {/* Node 1: Ingress */}
      <g className="ast-node">
        <rect x="26" y="76" width="88" height="46" rx="2" fill="#0E2238" stroke="#4CB8C4" strokeWidth="1.5" />
        <text x="34" y="93" fill="#4CB8C4" fontSize="8" fontFamily="monospace" fontWeight="bold">
          01 INGRESS
        </text>
        <text x="34" y="107" fill="#C9D6E3" fontSize="7.5" fontFamily="monospace">
          API Gateway
        </text>
      </g>

      {/* Connector 1 */}
      <line
        className="ast-conn"
        x1="114"
        y1="99"
        x2="146"
        y2="99"
        stroke="#A67C3D"
        strokeWidth="1.5"
        strokeDasharray="2 2"
      />

      {/* Node 2: Service */}
      <g className="ast-node">
        <rect x="146" y="76" width="88" height="46" rx="2" fill="#0E2238" stroke="#A67C3D" strokeWidth="1.5" />
        <text x="154" y="93" fill="#A67C3D" fontSize="8" fontFamily="monospace" fontWeight="bold">
          02 SERVICE
        </text>
        <text x="154" y="107" fill="#C9D6E3" fontSize="7.5" fontFamily="monospace">
          Stock Engine
        </text>
      </g>

      {/* Connector 2 */}
      <line
        className="ast-conn"
        x1="234"
        y1="99"
        x2="266"
        y2="99"
        stroke="#4CB8C4"
        strokeWidth="1.5"
        strokeDasharray="2 2"
      />

      {/* Node 3: Datastore */}
      <g className="ast-node">
        <rect x="266" y="76" width="88" height="46" rx="2" fill="#0E2238" stroke="#6E8B5C" strokeWidth="1.5" />
        <text x="274" y="93" fill="#6E8B5C" fontSize="8" fontFamily="monospace" fontWeight="bold">
          03 DATASTORE
        </text>
        <text x="274" y="107" fill="#C9D6E3" fontSize="7.5" fontFamily="monospace">
          PostgreSQL
        </text>
      </g>
    </svg>
  )
}
