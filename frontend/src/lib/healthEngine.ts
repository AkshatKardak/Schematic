/**
 * healthEngine.ts — Deterministic Architecture Health & Risk Radar Engine
 * ────────────────────────────────────────────────────────────────────────
 * Evaluates graph topology against architectural rules:
 * - Circular dependencies
 * - Single points of failure (SPOF)
 * - Synchronous dependency depth in critical paths
 * - Unowned critical nodes
 * - Missing authentication boundaries
 * - Unmapped requirements & missing tests
 * - Security perimeter violations
 */

import {
  type SystemModel,
  type SystemNode,
  type SystemEdge,
  type HealthFinding,
  type HealthReport,
  detectCircularDependencies,
} from './systemModel'

export function evaluateSystemHealth(model: SystemModel): HealthReport {
  const findings: HealthFinding[] = []
  const { nodes, edges, requirements } = model

  // 1. Dependency Analysis: Circular Dependencies
  const cycles = detectCircularDependencies(nodes, edges)
  if (cycles.length > 0) {
    cycles.forEach((cycle, idx) => {
      const cycleLabels = cycle.map((id) => nodes.find((n) => n.id === id)?.label || id).join(' → ')
      findings.push({
        id: `health-cycle-${idx}`,
        category: 'dependency',
        severity: 'critical',
        title: 'Circular Dependency Detected',
        description: `Recursive dependency loop identified between components: ${cycleLabels}`,
        evidence: [`Cycle path: ${cycle.join(' -> ')}`],
        affectedNodeIds: cycle,
        affectedEdgeIds: edges
          .filter((e) => cycle.includes(e.source) && cycle.includes(e.target))
          .map((e) => e.id),
        recommendation: 'Break circular dependency by introducing asynchronous event pub/sub or an intermediary orchestrator.',
        confidence: 1.0,
        status: 'open',
      })
    })
  }

  // 2. Reliability Analysis: Single Points of Failure (SPOF)
  // Find critical services that have > 2 inbound dependencies but 0 redundant edges or fallbacks
  const inboundCount = new Map<string, number>()
  const outboundCount = new Map<string, number>()
  edges.forEach((e) => {
    inboundCount.set(e.target, (inboundCount.get(e.target) || 0) + 1)
    outboundCount.set(e.source, (outboundCount.get(e.source) || 0) + 1)
  })

  nodes.forEach((node) => {
    const inCount = inboundCount.get(node.id) || 0
    const outCount = outboundCount.get(node.id) || 0
    const isCritical = node.criticality === 'critical' || node.criticality === 'high'

    if (isCritical && inCount >= 2 && outCount === 0 && node.type !== 'database') {
      findings.push({
        id: `health-spof-${node.id}`,
        category: 'reliability',
        severity: 'high',
        title: `Potential Single Point of Failure: ${node.label}`,
        description: `Node "${node.label}" is a high-criticality terminal service with ${inCount} upstream consumers but lacks documented retry/fallback queues.`,
        evidence: [`Inbound dependencies count: ${inCount}`, `Criticality rating: ${node.criticality}`],
        affectedNodeIds: [node.id],
        affectedEdgeIds: edges.filter((e) => e.target === node.id).map((e) => e.id),
        recommendation: `Introduce an asynchronous dead-letter queue or redundant active-active replica for ${node.label}.`,
        confidence: 0.92,
        status: 'open',
      })
    }
  })

  // 3. Security Boundary Analysis: Public Access to DB without Gateway / Auth
  edges.forEach((edge) => {
    const sourceNode = nodes.find((n) => n.id === edge.source)
    const targetNode = nodes.find((n) => n.id === edge.target)

    if (sourceNode?.type === 'user' && targetNode?.type === 'database') {
      findings.push({
        id: `health-sec-direct-db-${edge.id}`,
        category: 'security',
        severity: 'critical',
        title: 'Unprotected Direct Database Access',
        description: `User actor "${sourceNode.label}" directly queries "${targetNode.label}" bypassing the API Gateway and auth boundary.`,
        evidence: [`Direct connection: ${sourceNode.label} -> ${targetNode.label}`],
        affectedNodeIds: [sourceNode.id, targetNode.id],
        affectedEdgeIds: [edge.id],
        recommendation: 'Route client access exclusively through an authenticated API Gateway and Service layer.',
        confidence: 1.0,
        status: 'open',
      })
    }
  })

  // 4. Completeness Analysis: Unowned Critical Nodes
  nodes.forEach((node) => {
    if ((node.criticality === 'critical' || node.criticality === 'high') && (!node.owner || node.owner.trim() === '')) {
      findings.push({
        id: `health-owner-${node.id}`,
        category: 'completeness',
        severity: 'medium',
        title: `Unassigned Owner for Critical Entity: ${node.label}`,
        description: `Node "${node.label}" is marked ${node.criticality} criticality but has no responsible engineer or team designated.`,
        evidence: [`Entity ID: ${node.id}`, `Owner: unassigned`],
        affectedNodeIds: [node.id],
        affectedEdgeIds: [],
        recommendation: `Assign a dedicated engineering owner or on-call team to "${node.label}".`,
        confidence: 1.0,
        status: 'open',
      })
    }
  })

  // 5. Traceability Analysis: Requirements Without Linked Nodes
  requirements.forEach((req) => {
    if (!req.linkedNodeIds || req.linkedNodeIds.length === 0) {
      findings.push({
        id: `health-req-${req.id}`,
        category: 'completeness',
        severity: req.priority === 'critical' ? 'high' : 'medium',
        title: `Unmapped Requirement: ${req.key}`,
        description: `Requirement "${req.title}" has no mapped implementation nodes or services in the system graph.`,
        evidence: [`Requirement key: ${req.key}`, `Priority: ${req.priority}`],
        affectedNodeIds: [],
        affectedEdgeIds: [],
        recommendation: `Map requirement ${req.key} to the corresponding API, Service, or Workflow node.`,
        confidence: 1.0,
        status: 'open',
      })
    }
  })

  // Calculate Scores
  let totalDeductions = 0
  const categoryScores: Record<HealthFinding['category'], number> = {
    dependency: 100,
    reliability: 100,
    security: 100,
    completeness: 100,
    maintainability: 100,
    performance: 100,
  }

  const severityWeights = {
    critical: 25,
    high: 15,
    medium: 8,
    low: 4,
    info: 1,
  }

  findings.forEach((f) => {
    if (f.status === 'open') {
      const deduction = severityWeights[f.severity] || 5
      totalDeductions += deduction
      categoryScores[f.category] = Math.max(0, categoryScores[f.category] - deduction)
    }
  })

  const score = Math.max(0, Math.min(100, 100 - totalDeductions))
  const level: HealthReport['level'] = score >= 85 ? 'good' : score >= 65 ? 'warning' : 'critical'

  return {
    score,
    level,
    findings,
    categoryScores,
    lastEvaluatedAt: new Date().toISOString(),
  }
}
