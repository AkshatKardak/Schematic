import { describe, it, expect } from 'vitest'
import { detectArchitectureDrift, type ObservedSystemSnapshot } from '../lib/driftEngine'
import { DEFAULT_RETAIL_SYSTEM_MODEL } from '../lib/systemModel'

describe('driftEngine pure engine', () => {
  it('detects unrepresented entities present in observed snapshot but missing from blueprint', () => {
    const observed: ObservedSystemSnapshot = {
      version: 'v2.1',
      source: 'openapi',
      entities: [
        { id: 'node-unknown-service', type: 'service', name: 'Rogue Analytics Tracker', routeOrMethod: 'POST /track' },
      ],
    }

    const report = detectArchitectureDrift(DEFAULT_RETAIL_SYSTEM_MODEL, observed)
    expect(report.summary.unrepresentedCount).toBeGreaterThanOrEqual(1)
    const finding = report.findings.find((f) => f.type === 'unrepresented_entity')
    expect(finding).toBeDefined()
    expect(finding?.observedRefs).toContain('node-unknown-service')
  })

  it('detects missing entities in observed snapshot when intended nodes are not found', () => {
    const emptyObserved: ObservedSystemSnapshot = {
      version: 'v0.0',
      source: 'telemetry',
      entities: [],
    }

    const report = detectArchitectureDrift(DEFAULT_RETAIL_SYSTEM_MODEL, emptyObserved)
    expect(report.summary.missingCount).toBeGreaterThan(0)
    const missingFindings = report.findings.filter((f) => f.type === 'missing_entity')
    expect(missingFindings.length).toBeGreaterThan(0)
  })

  it('reports zero drift for fully synchronized snapshot', () => {
    const matchingObserved: ObservedSystemSnapshot = {
      version: 'v1.0',
      source: 'repo_scan',
      entities: DEFAULT_RETAIL_SYSTEM_MODEL.nodes.map((n) => ({
        id: n.id,
        type: n.type,
        name: n.label,
      })),
    }

    const report = detectArchitectureDrift(DEFAULT_RETAIL_SYSTEM_MODEL, matchingObserved)
    expect(report.summary.unrepresentedCount).toBe(0)
    expect(report.summary.missingCount).toBe(0)
    expect(report.driftScore).toBe(0)
  })
})
