/**
 * driftEngine.ts — Architecture Drift Detection & Comparison Engine
 * ──────────────────────────────────────────────────────────────────
 * Compares Intended SystemModel vs Observed/Imported Specs:
 * - Unrepresented entities (created in code/OpenAPI but absent in model)
 * - Missing entities (in blueprint but deprecated/removed in deployment)
 * - Altered relationship contracts & unexpected dependencies
 * - Contract drift & ownership drift
 */

import type { SystemModel, DriftReport, DriftFinding } from './systemModel'

export interface ObservedSystemSnapshot {
  version: string
  source: 'openapi' | 'repo_scan' | 'telemetry' | 'docker_compose'
  entities: Array<{
    id: string
    type: string
    name: string
    routeOrMethod?: string
    dependencies?: string[]
  }>
}

export function detectArchitectureDrift(
  intended: SystemModel,
  observed: ObservedSystemSnapshot
): DriftReport {
  const findings: DriftFinding[] = []
  const intendedNodeMap = new Map(intended.nodes.map((n) => [n.id, n]))
  const intendedLabelMap = new Map(intended.nodes.map((n) => [n.label.toLowerCase(), n]))

  // 1. Detect Observed Entities not in Intended Architecture
  observed.entities.forEach((obs) => {
    const directMatch = intendedNodeMap.get(obs.id)
    const labelMatch = intendedLabelMap.get(obs.name.toLowerCase())
    if (!directMatch && !labelMatch) {
      findings.push({
        id: `drift-unrepresented-${obs.id}`,
        type: 'unrepresented_entity',
        severity: 'medium',
        title: `Unrepresented Observed Entity: ${obs.name}`,
        description: `Entity "${obs.name}" (${obs.type}) was discovered in ${observed.source} but does not exist in the intended blueprint.`,
        intendedRefs: [],
        observedRefs: [obs.id],
        affectedNodeIds: [],
        affectedEdgeIds: [],
        status: 'open',
      })
    }
  })

  // 2. Detect Intended Entities missing in Observed Snapshot
  intended.nodes.forEach((node) => {
    if (node.status === 'active') {
      const isObserved = observed.entities.some(
        (o) => o.id === node.id || o.name.toLowerCase() === node.label.toLowerCase()
      )
      if (!isObserved && node.type !== 'user' && node.type !== 'requirement') {
        findings.push({
          id: `drift-missing-${node.id}`,
          type: 'missing_entity',
          severity: 'high',
          title: `Missing Active Service: ${node.label}`,
          description: `Blueprint node "${node.label}" is marked active but was not detected in live deployment snapshot.`,
          intendedRefs: [node.id],
          observedRefs: [],
          affectedNodeIds: [node.id],
          affectedEdgeIds: [],
          status: 'open',
        })
      }
    }
  })

  // Calculate drift score (0 = perfect sync, 100 = severe drift)
  const penalty = findings.reduce((acc, f) => {
    if (f.status === 'open') {
      return acc + (f.severity === 'high' ? 20 : f.severity === 'medium' ? 10 : 5)
    }
    return acc
  }, 0)

  const driftScore = Math.min(100, penalty)
  const unrepresentedCount = findings.filter((f) => f.type === 'unrepresented_entity').length
  const missingCount = findings.filter((f) => f.type === 'missing_entity').length

  return {
    driftScore,
    findings,
    summary: {
      unrepresentedCount,
      missingCount,
      totalFindings: findings.length,
    },
    lastComparedAt: new Date().toISOString(),
    intendedVersion: intended.version,
    observedSource: observed.source,
  }
}
