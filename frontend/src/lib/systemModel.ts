/**
 * systemModel.ts — Canonical System Graph Architecture & Domain Types
 * ─────────────────────────────────────────────────────────────────────
 * FRONTEND-OWNED DOMAIN MODEL:
 * The frontend owns this rich semantic entity graph (nodes, edges, provenance,
 * requirements, risks, decisions, scenarios, and health reports) for
 * interactive graph editing, risk analysis, and 3D visual projection.
 *
 * BACKEND BRIDGE & PERSISTENCE:
 * The backend (`backend/app/schemas/scene.py`) stores this graph canonically
 * inside `Scene.config_json` (specifically under `config_json.system_model`).
 *
 * Bidirectional adapters (`systemModelToSceneConfig` and `sceneToSystemModel`)
 * provide lossless translation between the rich graph AST and the backend wire entities.
 * ─────────────────────────────────────────────────────────────────────
 */

import type { SceneConfig, TemplateType, Scene, Stage } from './types'

export type SystemNodeType =
  | 'requirement'
  | 'feature'
  | 'user'
  | 'workflow'
  | 'service'
  | 'api'
  | 'database'
  | 'queue'
  | 'integration'
  | 'deployment'
  | 'risk'
  | 'decision'
  | 'test'
  | 'document'

export type RelationshipType =
  | 'depends_on'
  | 'contains'
  | 'implements'
  | 'calls'
  | 'reads_from'
  | 'writes_to'
  | 'publishes'
  | 'subscribes'
  | 'triggers'
  | 'authenticates'
  | 'owns'
  | 'monitors'
  | 'blocks'
  | 'tested_by'
  | 'documented_by'
  | 'derived_from'

export interface SourceReference {
  id: string
  type: 'document' | 'requirement' | 'code' | 'api' | 'task' | 'test' | 'decision'
  title: string
  location?: string
  excerpt?: string
  url?: string
  lineStart?: number
  lineEnd?: number
}

export interface ProvenanceMetadata {
  origin: 'user' | 'ai' | 'imported' | 'template'
  confidence?: number
  explanation?: string
  createdAt: string
  updatedAt: string
}

export interface SystemNode {
  id: string
  type: SystemNodeType
  label: string
  description?: string
  status?: 'draft' | 'planned' | 'building' | 'active' | 'deprecated'
  owner?: string
  team?: string
  tags?: string[]
  healthScore?: number
  criticality?: 'low' | 'medium' | 'high' | 'critical'
  sourceRefs?: SourceReference[]
  decisions?: string[]
  requirements?: string[]
  risks?: string[]
  metadata?: Record<string, unknown>
  position?: [number, number, number]
  provenance: ProvenanceMetadata
}

export interface SystemEdge {
  id: string
  source: string
  target: string
  type: RelationshipType
  label?: string
  description?: string
  criticality?: 'low' | 'medium' | 'high' | 'critical'
  direction?: 'directed' | 'bidirectional'
  synchronous?: boolean
  sourceRefs?: SourceReference[]
  risks?: string[]
  provenance: ProvenanceMetadata
}

export interface Requirement {
  id: string
  key: string
  title: string
  description: string
  type: 'functional' | 'non-functional' | 'security' | 'performance' | 'compliance'
  priority: 'low' | 'medium' | 'high' | 'critical'
  status: 'draft' | 'confirmed' | 'in-progress' | 'complete' | 'blocked'
  sourceRefs: SourceReference[]
  linkedNodeIds: string[]
  linkedEdgeIds: string[]
  linkedTestIds?: string[]
  acceptanceCriteria?: string[]
  coverage: 'unmapped' | 'partial' | 'mapped' | 'verified'
}

export interface SystemRisk {
  id: string
  title: string
  description: string
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical'
  category: 'reliability' | 'security' | 'scalability' | 'compliance' | 'operational'
  mitigation?: string
  affectedNodeIds: string[]
  affectedEdgeIds: string[]
  status: 'open' | 'mitigated' | 'accepted'
}

export interface ArchitectureDecision {
  id: string
  key: string
  title: string
  status: 'proposed' | 'accepted' | 'superseded' | 'rejected'
  context: string
  decision: string
  consequences: string
  sourceRefs?: SourceReference[]
  affectedNodeIds: string[]
  date: string
}

export interface ScenarioStep {
  id: string
  nodeId: string
  action: string
  label: string
  description?: string
  isCritical?: boolean
  failureChance?: number
  fallbackNodeId?: string
}

export interface Scenario {
  id: string
  name: string
  description: string
  steps: ScenarioStep[]
  criticalPathNodeIds: string[]
}

export interface SourceDocument {
  id: string
  title: string
  format: 'markdown' | 'openapi' | 'mermaid' | 'docker_compose' | 'sql' | 'text'
  content: string
  version?: string
}

export interface HealthFinding {
  id: string
  category: 'dependency' | 'reliability' | 'security' | 'completeness' | 'maintainability' | 'performance'
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical'
  title: string
  description: string
  evidence: string[]
  affectedNodeIds: string[]
  affectedEdgeIds: string[]
  recommendation: string
  confidence?: number
  status: 'open' | 'accepted' | 'dismissed' | 'resolved'
}

export interface HealthReport {
  score: number
  level: 'good' | 'warning' | 'critical'
  findings: HealthFinding[]
  categoryScores: Record<HealthFinding['category'], number>
  lastEvaluatedAt: string
}

export interface DriftFinding {
  id: string
  type:
    | 'unrepresented_entity'
    | 'missing_entity'
    | 'changed_relationship'
    | 'changed_contract'
    | 'deprecated_reference'
    | 'unmapped_requirement'
    | 'unexpected_dependency'
    | 'ownership_change'
    | 'security_boundary_change'
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical'
  title: string
  description: string
  intendedRefs: string[]
  observedRefs: string[]
  affectedNodeIds: string[]
  affectedEdgeIds: string[]
  status: 'open' | 'intentional' | 'accepted' | 'resolved'
}

export interface DriftReport {
  driftScore: number
  findings: DriftFinding[]
  summary: {
    unrepresentedCount: number
    missingCount: number
    totalFindings: number
  }
  lastComparedAt: string
  intendedVersion: number
  observedSource: string
}

export type SimulationCondition =
  | 'slow-network'
  | 'offline'
  | 'api-timeout'
  | 'database-failure'
  | 'third-party-failure'
  | 'rate-limited'
  | 'keyboard-only'
  | 'screen-reader'
  | 'reduced-motion'
  | 'high-contrast'
  | 'large-text'
  | 'small-screen'

export interface SimulationResult {
  id: string
  scenarioId: string
  condition: SimulationCondition
  affectedNodeIds: string[]
  affectedEdgeIds: string[]
  brokenSteps: string[]
  degradedSteps: string[]
  successfulSteps: string[]
  findings: HealthFinding[]
  recommendations: string[]
  timelineTranscript: Array<{
    stepIndex: number
    label: string
    status: 'success' | 'degraded' | 'failed'
    details: string
  }>
}

export type SystemView =
  | 'architecture'
  | 'user-journey'
  | 'data-flow'
  | 'security'
  | 'ownership'
  | 'reliability'
  | 'requirements'
  | 'deployment'
  | 'risk'

export interface SystemModel {
  id: string
  name: string
  description?: string
  version: number
  nodes: SystemNode[]
  edges: SystemEdge[]
  requirements: Requirement[]
  risks: SystemRisk[]
  decisions: ArchitectureDecision[]
  scenarios: Scenario[]
  documents: SourceDocument[]
  health: HealthReport
  drift?: DriftReport
  createdAt: string
  updatedAt: string
}

/* ─────────────────────────────────────────────────────────────
 * Reference Default System Models for Schematic
 * ───────────────────────────────────────────────────────────── */

export const DEFAULT_RETAIL_SYSTEM_MODEL: SystemModel = {
  id: 'model-retail-inventory',
  name: 'Retail Inventory & Replenishment Mesh',
  description: 'Multi-store connected stock tracking, threshold sentinel, alert routing, and automated supplier replenishment.',
  version: 2,
  createdAt: '2026-08-19T00:00:00.000Z',
  updatedAt: '2026-08-19T00:00:00.000Z',
  nodes: [
    {
      id: 'node-retailer',
      type: 'user',
      label: 'Store Operations Lead',
      description: 'Floor manager managing stock levels and accepting supplier replenishments.',
      status: 'active',
      owner: 'Retail Ops Team',
      team: 'Operations',
      criticality: 'medium',
      position: [-10, 4, 10],
      provenance: { origin: 'user', confidence: 1.0, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'node-dashboard',
      type: 'feature',
      label: 'Inventory Dashboard',
      description: 'Single pane of glass for real-time stock levels, threshold alerts, and reorder triggers.',
      status: 'active',
      owner: 'Frontend Team',
      team: 'Core App',
      criticality: 'high',
      position: [-5, 3, 4],
      provenance: { origin: 'user', confidence: 1.0, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'node-api-gw',
      type: 'api',
      label: 'API Gateway',
      description: 'TLS termination, rate limiting, and JWT authentication boundary for all clients.',
      status: 'active',
      owner: 'Infra Platform',
      team: 'Infrastructure',
      criticality: 'critical',
      position: [0, 2, 0],
      provenance: { origin: 'user', confidence: 1.0, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'node-stock-svc',
      type: 'service',
      label: 'Stock Service',
      description: 'Atomic inventory ledger maintaining SKUs, reservation holds, and write-through cache.',
      status: 'active',
      owner: 'Inventory Team',
      team: 'Backend',
      criticality: 'critical',
      position: [5, 2, -6],
      provenance: {
        origin: 'ai',
        confidence: 0.94,
        explanation: 'Extracted from requirement: "Inventory counts must update atomically on barcode scan."',
        createdAt: '2026-08-19',
        updatedAt: '2026-08-19',
      },
    },
    {
      id: 'node-inventory-db',
      type: 'database',
      label: 'Inventory State DB',
      description: 'PostgreSQL distributed replica cluster storing partitioned stock tables and audit logs.',
      status: 'active',
      owner: 'Data Platform',
      team: 'Database Ops',
      criticality: 'critical',
      position: [11, -1, -12],
      provenance: { origin: 'user', confidence: 1.0, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'node-alert-sentry',
      type: 'service',
      label: 'Alert Sentry Service',
      description: 'Evaluates low-stock thresholds against dynamic demand velocity rules.',
      status: 'active',
      owner: 'Telemetry Team',
      team: 'Backend',
      criticality: 'high',
      position: [-6, 3, -14],
      provenance: {
        origin: 'ai',
        confidence: 0.91,
        explanation: 'Inferred from requirement: "Notify store manager when stock falls below 15 units."',
        createdAt: '2026-08-19',
        updatedAt: '2026-08-19',
      },
    },
    {
      id: 'node-retry-queue',
      type: 'queue',
      label: 'Notification Dead-Letter Queue',
      description: 'Kafka / SQS topic providing guaranteed delivery with exponential backoff on outage.',
      status: 'active',
      owner: 'Infra Platform',
      team: 'Infrastructure',
      criticality: 'high',
      position: [-11, 2, -22],
      provenance: {
        origin: 'ai',
        confidence: 0.96,
        explanation: 'Added via Architectural Resilience Recommendation to eliminate Notification SPOF.',
        createdAt: '2026-08-19',
        updatedAt: '2026-08-19',
      },
    },
    {
      id: 'node-supplier-hub',
      type: 'integration',
      label: 'Supplier EDI Gateway',
      description: 'External EDI / AS2 webhook connector for automated wholesale purchase orders.',
      status: 'active',
      owner: 'Integrations Team',
      team: 'Enterprise',
      criticality: 'medium',
      position: [7, 4, -24],
      provenance: { origin: 'user', confidence: 0.88, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
  ],
  edges: [
    {
      id: 'edge-1',
      source: 'node-retailer',
      target: 'node-dashboard',
      type: 'depends_on',
      label: 'Interacts with UI',
      synchronous: true,
      criticality: 'medium',
      provenance: { origin: 'user', confidence: 1.0, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'edge-2',
      source: 'node-dashboard',
      target: 'node-api-gw',
      type: 'calls',
      label: 'HTTPS / GraphQL Queries',
      synchronous: true,
      criticality: 'critical',
      provenance: { origin: 'user', confidence: 1.0, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'edge-3',
      source: 'node-api-gw',
      target: 'node-stock-svc',
      type: 'calls',
      label: 'gRPC Internal Call',
      synchronous: true,
      criticality: 'critical',
      provenance: { origin: 'user', confidence: 1.0, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'edge-4',
      source: 'node-stock-svc',
      target: 'node-inventory-db',
      type: 'reads_from',
      label: 'SQL Queries & Locks',
      synchronous: true,
      criticality: 'critical',
      provenance: { origin: 'user', confidence: 1.0, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'edge-5',
      source: 'node-stock-svc',
      target: 'node-alert-sentry',
      type: 'triggers',
      label: 'Stock Delta Events',
      synchronous: false,
      criticality: 'high',
      provenance: { origin: 'ai', confidence: 0.92, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'edge-6',
      source: 'node-alert-sentry',
      target: 'node-retry-queue',
      type: 'publishes',
      label: 'Async Alert Payloads',
      synchronous: false,
      criticality: 'high',
      provenance: { origin: 'ai', confidence: 0.95, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
    {
      id: 'edge-7',
      source: 'node-alert-sentry',
      target: 'node-supplier-hub',
      type: 'triggers',
      label: 'Replenishment Orders',
      synchronous: false,
      criticality: 'medium',
      provenance: { origin: 'user', confidence: 0.9, createdAt: '2026-08-19', updatedAt: '2026-08-19' },
    },
  ],
  requirements: [
    {
      id: 'req-001',
      key: 'REQ-01',
      title: 'Real-Time Inventory Paging & Search',
      description: 'Store operations leads must be able to view stock counts with sub-second latency.',
      type: 'functional',
      priority: 'high',
      status: 'complete',
      sourceRefs: [{ id: 'src-1', type: 'document', title: 'Product Requirements Doc v2.1', excerpt: 'Sub-second inventory lookups across 50,000 SKUs.' }],
      linkedNodeIds: ['node-retailer', 'node-dashboard', 'node-stock-svc'],
      linkedEdgeIds: ['edge-1', 'edge-2'],
      coverage: 'verified',
    },
    {
      id: 'req-002',
      key: 'REQ-02',
      title: 'Automated Low-Stock Threshold Alerts',
      description: 'Trigger actionable alert notifications when a SKU inventory falls below reorder minimum.',
      type: 'functional',
      priority: 'critical',
      status: 'complete',
      sourceRefs: [{ id: 'src-2', type: 'document', title: 'Operational Threshold Specs', excerpt: 'Alert sent within 2 seconds of threshold breach.' }],
      linkedNodeIds: ['node-stock-svc', 'node-alert-sentry', 'node-retry-queue'],
      linkedEdgeIds: ['edge-5', 'edge-6'],
      coverage: 'mapped',
    },
    {
      id: 'req-003',
      key: 'REQ-03',
      title: 'Zero Single-Point-of-Failure on Alert Fanout',
      description: 'Alert delivery must survive third-party push notification downtime without loss.',
      type: 'non-functional',
      priority: 'critical',
      status: 'complete',
      sourceRefs: [{ id: 'src-3', type: 'decision', title: 'ADR-04: Asynchronous Queue Retry Architecture' }],
      linkedNodeIds: ['node-alert-sentry', 'node-retry-queue'],
      linkedEdgeIds: ['edge-6'],
      coverage: 'verified',
    },
  ],
  risks: [
    {
      id: 'risk-001',
      title: 'Synchronous Database Bottleneck',
      description: 'Direct SQL write contention during peak morning barcode scans.',
      severity: 'medium',
      category: 'scalability',
      mitigation: 'Implement Redis write-through caching layer on Stock Service.',
      affectedNodeIds: ['node-stock-svc', 'node-inventory-db'],
      affectedEdgeIds: ['edge-4'],
      status: 'mitigated',
    },
  ],
  decisions: [
    {
      id: 'adr-001',
      key: 'ADR-01',
      title: 'Asynchronous Event-Driven Alerting via Kafka',
      status: 'accepted',
      context: 'Synchronous REST calls to push notification services blocked stock checkouts when carrier APIs lagged.',
      decision: 'Decouple notification delivery into background queues with 5-day dead-letter retention.',
      consequences: 'Eliminates cascading outages; requires distributed event monitoring.',
      affectedNodeIds: ['node-alert-sentry', 'node-retry-queue'],
      date: '2026-08-15',
    },
  ],
  scenarios: [
    {
      id: 'scen-low-stock',
      name: 'Low Stock Alert & Auto-Replenish Flow',
      description: 'Item purchased at POS -> Stock decremented -> Threshold breached -> Async retry queue dispatched -> Supplier PO generated.',
      criticalPathNodeIds: ['node-stock-svc', 'node-inventory-db', 'node-alert-sentry', 'node-retry-queue', 'node-supplier-hub'],
      steps: [
        { id: 's1', nodeId: 'node-dashboard', action: 'Scan Barcode', label: 'Item Sold at POS #04', isCritical: true },
        { id: 's2', nodeId: 'node-stock-svc', action: 'Decrement SKU', label: 'Stock count drops: 16 → 14', isCritical: true },
        { id: 's2b', nodeId: 'node-inventory-db', action: 'Commit Stock Write', label: 'Commit decrement to Inventory State DB', isCritical: true },
        { id: 's3', nodeId: 'node-alert-sentry', action: 'Threshold Check', label: 'Threshold ≤ 15 breached', isCritical: true },
        { id: 's4', nodeId: 'node-retry-queue', action: 'Enqueue Alert', label: 'Persisted to Dead-Letter Queue', isCritical: true },
        { id: 's5', nodeId: 'node-supplier-hub', action: 'Trigger PO', label: 'Purchase order EDI dispatched', isCritical: false },
      ],
    },
  ],
  documents: [
    {
      id: 'doc-specs',
      title: 'Retail Inventory Architecture Blueprint',
      format: 'markdown',
      content: '# Retail Inventory Architecture\nComprehensive spec for distributed stock ledger and autonomous alerts.',
    },
  ],
  health: {
    score: 96,
    level: 'good',
    findings: [],
    categoryScores: {
      dependency: 98,
      reliability: 95,
      security: 96,
      completeness: 94,
      maintainability: 96,
      performance: 97,
    },
    lastEvaluatedAt: '2026-08-19T00:00:00.000Z',
  },
}

/* ─────────────────────────────────────────────────────────────
 * Graph Traversal & Topology Helpers
 * ───────────────────────────────────────────────────────────── */

/** Check if graph has circular dependencies */
export function detectCircularDependencies(nodes: SystemNode[], edges: SystemEdge[]): string[][] {
  const adj = new Map<string, string[]>()
  nodes.forEach((n) => adj.set(n.id, []))
  edges.forEach((e) => {
    if (e.type === 'depends_on' || e.type === 'calls') {
      const list = adj.get(e.source) || []
      list.push(e.target)
      adj.set(e.source, list)
    }
  })

  const visited = new Set<string>()
  const recStack = new Set<string>()
  const cycles: string[][] = []

  function dfs(curr: string, path: string[]) {
    visited.add(curr)
    recStack.add(curr)
    path.push(curr)

    const neighbors = adj.get(curr) || []
    for (const next of neighbors) {
      if (!visited.has(next)) {
        dfs(next, [...path])
      } else if (recStack.has(next)) {
        const cycleStartIndex = path.indexOf(next)
        if (cycleStartIndex !== -1) {
          cycles.push([...path.slice(cycleStartIndex), next])
        }
      }
    }

    recStack.delete(curr)
  }

  for (const node of nodes) {
    if (!visited.has(node.id)) {
      dfs(node.id, [])
    }
  }

  return cycles
}

/** Find all upstream dependencies of a node */
export function getUpstreamDependencies(nodeId: string, edges: SystemEdge[]): Set<string> {
  const upstream = new Set<string>()
  const queue = [nodeId]

  while (queue.length > 0) {
    const current = queue.shift()!
    edges.forEach((e) => {
      if (e.target === current && !upstream.has(e.source)) {
        upstream.add(e.source)
        queue.push(e.source)
      }
    })
  }

  return upstream
}

/** Find all downstream dependents of a node */
export function getDownstreamDependents(nodeId: string, edges: SystemEdge[]): Set<string> {
  const downstream = new Set<string>()
  const queue = [nodeId]

  while (queue.length > 0) {
    const current = queue.shift()!
    edges.forEach((e) => {
      if (e.source === current && !downstream.has(e.target)) {
        downstream.add(e.target)
        queue.push(e.target)
      }
    })
  }

  return downstream
}

/* ─────────────────────────────────────────────────────────────
 * Canonical Model Adapters (SystemModel <-> Scene / Stage)
 * ───────────────────────────────────────────────────────────── */

/**
 * Convert a SystemModel to a backend-compatible SceneConfig structure.
 */
export function systemModelToSceneConfig(
  model: SystemModel,
  template: TemplateType = 'linear_pipeline'
): SceneConfig {
  const stageConfigs =
    model.scenarios[0]?.steps.map((step) => {
      const node = model.nodes.find((n) => n.id === step.nodeId)
      return {
        title: step.label,
        description: step.description || node?.description || '',
        nodes: node
          ? [
              {
                id: node.id,
                label: node.label,
                type: node.type,
                position: node.position,
              },
            ]
          : [],
        connections: [],
      }
    }) ||
    model.nodes.map((n) => ({
      title: n.label,
      description: n.description || '',
      nodes: [
        {
          id: n.id,
          label: n.label,
          type: n.type,
          position: n.position,
        },
      ],
      connections: [],
    }))

  return {
    template,
    version: model.version,
    stages: stageConfigs,
    globals: {
      modelId: model.id,
      name: model.name,
      description: model.description,
    },
    system_model: model,
  }
}

/**
 * Reconstruct or project a SystemModel from a backend Scene and its Stages.
 */
export function sceneToSystemModel(scene: Scene): SystemModel {
  // If scene config contains embedded system_model, return it directly
  const cfg = scene.config_json as (SceneConfig & { system_model?: SystemModel }) | undefined
  if (cfg?.system_model && typeof cfg.system_model === 'object' && 'nodes' in (cfg.system_model as object)) {
    return cfg.system_model as SystemModel
  }

  // Otherwise, construct a valid SystemModel projection from stages
  const stages = scene.stages || []
  const nodes: SystemNode[] = []
  const edges: SystemEdge[] = []
  const now = new Date().toISOString()

  stages.forEach((stg: Stage, idx: number) => {
    const nodeId = `node-stage-${stg.id || idx}`
    nodes.push({
      id: nodeId,
      type: 'service',
      label: stg.title,
      description: stg.description || undefined,
      criticality: 'medium',
      position: [idx * 3 - ((stages.length - 1) * 3) / 2, 0, 0],
      provenance: {
        origin: 'imported',
        confidence: 1.0,
        createdAt: stg.created_at || now,
        updatedAt: stg.updated_at || now,
      },
    })

    if (idx > 0) {
      const prevNodeId = `node-stage-${stages[idx - 1].id || idx - 1}`
      edges.push({
        id: `edge-${prevNodeId}-${nodeId}`,
        source: prevNodeId,
        target: nodeId,
        type: 'calls',
        label: 'Sequential Transition',
        synchronous: true,
        criticality: 'medium',
        provenance: {
          origin: 'imported',
          confidence: 1.0,
          createdAt: now,
          updatedAt: now,
        },
      })
    }
  })

  return {
    id: `model-${scene.id}`,
    name: scene.title || 'Scene Architecture',
    description: `System Model projection for Scene ${scene.id}`,
    version: scene.version_number || 1,
    nodes,
    edges,
    requirements: [],
    risks: [],
    decisions: [],
    scenarios: [
      {
        id: `scen-${scene.id}`,
        name: scene.title || 'Stage Progression',
        description: 'Sequential walkthrough of stages',
        criticalPathNodeIds: nodes.map((n) => n.id),
        steps: stages.map((stg, i) => ({
          id: `step-${stg.id || i}`,
          nodeId: `node-stage-${stg.id || i}`,
          action: stg.title,
          label: stg.title,
          description: stg.description || '',
          isCritical: true,
        })),
      },
    ],
    documents: [],
    health: {
      score: 100,
      level: 'good',
      findings: [],
      categoryScores: {
        dependency: 100,
        reliability: 100,
        security: 100,
        completeness: 100,
        maintainability: 100,
        performance: 100,
      },
      lastEvaluatedAt: now,
    },
    createdAt: scene.created_at || now,
    updatedAt: scene.updated_at || now,
  }
}
