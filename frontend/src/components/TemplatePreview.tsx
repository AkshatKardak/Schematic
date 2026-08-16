import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import type { TemplateType } from '../lib/types'

const TEMPLATE_GRAPHS: Partial<Record<TemplateType, { nodes: [number,number,number][]; edges: [number,number][] }>> = {
  linear_pipeline: {
    nodes: [[-1.5,0,0],[-0.5,0,0],[0.5,0,0],[1.5,0,0]],
    edges: [[0,1],[1,2],[2,3]],
  },
  branching_decision: {
    nodes: [[-1.5,0,0],[0,0.8,0],[0,-0.8,0],[1.5,0.8,0],[1.5,-0.8,0]],
    edges: [[0,1],[0,2],[1,3],[2,4]],
  },
  microservices_mesh: {
    nodes: [[0,0,0],[-1.2,1,0],[1.2,1,0],[-1.2,-1,0],[1.2,-1,0]],
    edges: [[0,1],[0,2],[0,3],[0,4]],
  },
  event_driven: {
    nodes: [[-1,-1,0],[0,-1,0],[1,-1,0],[-1,0,0],[0,0,0],[1,0,0]],
    edges: [[0,1],[1,2],[3,4],[4,5]],
  },
  hub_spoke: {
    nodes: [[0,0,0],[-1.2,1,0],[1.2,1,0],[-1.2,-1,0],[1.2,-1,0]],
    edges: [[0,1],[0,2],[0,3],[0,4]],
  },
  warehouse_grid: {
    nodes: [[-1,-1,0],[0,-1,0],[1,-1,0],[-1,0,0],[0,0,0],[1,0,0],[-1,1,0],[0,1,0],[1,1,0]],
    edges: [[0,1],[1,2],[3,4],[4,5],[6,7],[7,8],[0,3],[3,6],[1,4],[4,7],[2,5],[5,8]],
  },
  branching: {
    nodes: [[-1.5,0,0],[0,0.8,0],[0,-0.8,0],[1.5,0.8,0],[1.5,-0.8,0]],
    edges: [[0,1],[0,2],[1,3],[2,4]],
  },
}

function PreviewScene({ type }: { type: TemplateType }) {
  const graph = TEMPLATE_GRAPHS[type] || TEMPLATE_GRAPHS['linear_pipeline']!
  const { nodes, edges } = graph
  return (
    <>
      {nodes.map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[0.18,0.18,0.18]} />
          <meshBasicMaterial color="#C9D6E3" wireframe />
        </mesh>
      ))}
      {edges.map(([a, b], i) => (
        <Line
          key={i}
          points={[nodes[a], nodes[b]]}
          color="#A67C3D"
          lineWidth={1}
          transparent
          opacity={0.6}
        />
      ))}
    </>
  )
}

const LABELS: Partial<Record<TemplateType, string>> = {
  linear_pipeline: 'Linear Pipeline',
  branching_decision: 'Branching Decision',
  microservices_mesh: 'Microservices Mesh',
  event_driven: 'Event-Driven Architecture',
  hub_spoke: 'Hub & Spoke',
  warehouse_grid: 'Warehouse Grid',
  branching: 'Branching Flow',
  custom: 'Custom Architecture',
}

export default function TemplatePreview({
  type,
  selected,
  onClick,
}: {
  type: TemplateType
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-shrink-0 w-44 border rounded-lg overflow-hidden transition-colors ${
        selected
          ? 'border-signal-cyan shadow-[0_0_0_1px_#4CB8C4]'
          : 'border-steel-border hover:border-chalk-line'
      }`}
    >
      <div className="h-28 bg-blueprint-ink">
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 4], fov: 50 }}
          gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
        >
          <PreviewScene type={type} />
        </Canvas>
      </div>
      <div className="bg-blueprint-paper px-2 py-1.5">
        <p className="font-mono text-[10px] uppercase tracking-widest text-graphite-muted">
          {LABELS[type]}
        </p>
      </div>
    </button>
  )
}
