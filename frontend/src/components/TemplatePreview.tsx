import { Canvas } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import type { TemplateType } from '../lib/types'

const TEMPLATE_GRAPHS: Partial<Record<TemplateType, { nodes: [number, number, number][]; edges: [number, number][] }>> = {
  linear_pipeline: {
    nodes: [[-1.5, 0, 0], [-0.5, 0, 0], [0.5, 0, 0], [1.5, 0, 0]],
    edges: [[0, 1], [1, 2], [2, 3]],
  },
  hub_spoke: {
    nodes: [[0, 0, 0], [-1.2, 1, 0], [1.2, 1, 0], [-1.2, -1, 0], [1.2, -1, 0]],
    edges: [[0, 1], [0, 2], [0, 3], [0, 4]],
  },
  warehouse_grid: {
    nodes: [
      [-1, -1, 0], [0, -1, 0], [1, -1, 0],
      [-1, 0, 0], [0, 0, 0], [1, 0, 0],
      [-1, 1, 0], [0, 1, 0], [1, 1, 0],
    ],
    edges: [
      [0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8],
      [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8],
    ],
  },
  branching: {
    nodes: [[-1.5, 0, 0], [0, 0.8, 0], [0, -0.8, 0], [1.5, 0.8, 0], [1.5, -0.8, 0]],
    edges: [[0, 1], [0, 2], [1, 3], [2, 4]],
  },
  event_driven_mesh: {
    nodes: [[-1.6, 0.6, 0], [-1.6, -0.6, 0], [0, 0, 0], [1.6, 0.8, 0], [1.6, 0, 0], [0, -1.1, 0]],
    edges: [[0, 2], [1, 2], [2, 3], [2, 4], [2, 5]],
  },
  cqrs_event_sourcing: {
    nodes: [[-1.5, 0.8, 0], [-0.5, 0.8, 0], [0.8, 0.8, 0], [0.8, -0.8, 0], [-0.5, -0.8, 0], [-1.5, -0.8, 0]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
  },
  microservices_dag: {
    nodes: [[-1.6, 0, 0], [-0.5, 0.8, 0], [-0.5, -0.8, 0], [0.6, 0.8, 0], [0.6, -0.8, 0], [1.6, 0, 0]],
    edges: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]],
  },
  serverless_edge: {
    nodes: [[-1.8, 0, 0], [-0.6, 0.9, 0], [-0.6, 0, 0], [-0.6, -0.9, 0], [0.6, 0, 0], [1.7, 0, 0]],
    edges: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5]],
  },
}

function PreviewScene({ type }: { type: TemplateType }) {
  const graph = TEMPLATE_GRAPHS[type] || TEMPLATE_GRAPHS['linear_pipeline']!
  const { nodes, edges } = graph
  return (
    <>
      {nodes.map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[0.18, 0.18, 0.18]} />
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
  hub_spoke: 'Hub & Spoke',
  warehouse_grid: 'Warehouse Grid',
  branching: 'Branching Flow',
  event_driven_mesh: 'Event-Driven Mesh',
  cqrs_event_sourcing: 'CQRS & Event Sourcing',
  microservices_dag: 'Microservices DAG',
  serverless_edge: 'Serverless Edge & KV',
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
          {LABELS[type] || type}
        </p>
      </div>
    </button>
  )
}
