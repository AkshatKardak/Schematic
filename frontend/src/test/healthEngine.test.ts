import { describe, it, expect } from 'vitest'
import { evaluateSystemHealth } from '../lib/healthEngine'
import { DEFAULT_RETAIL_SYSTEM_MODEL, type SystemModel } from '../lib/systemModel'

describe('healthEngine pure engine', () => {
  it('evaluates healthy system model and produces valid score structure', () => {
    const report = evaluateSystemHealth(DEFAULT_RETAIL_SYSTEM_MODEL)

    expect(report.score).toBeGreaterThan(0)
    expect(report.score).toBeLessThanOrEqual(100)
    expect(report.categoryScores.dependency).toBeDefined()
    expect(report.categoryScores.reliability).toBeDefined()
    expect(report.categoryScores.security).toBeDefined()
    expect(report.categoryScores.completeness).toBeDefined()
  })

  it('detects circular dependencies and flags critical finding', () => {
    const cyclicModel: SystemModel = {
      ...DEFAULT_RETAIL_SYSTEM_MODEL,
      nodes: [
        {
          id: 'srv-a',
          type: 'service',
          label: 'Service A',
          status: 'active',
          owner: 'Team',
          team: 'T',
          provenance: { origin: 'user', createdAt: '2026-08-19', updatedAt: '2026-08-19' },
        },
        {
          id: 'srv-b',
          type: 'service',
          label: 'Service B',
          status: 'active',
          owner: 'Team',
          team: 'T',
          provenance: { origin: 'user', createdAt: '2026-08-19', updatedAt: '2026-08-19' },
        },
      ],
      edges: [
        {
          id: 'e1',
          source: 'srv-a',
          target: 'srv-b',
          type: 'calls',
          provenance: { origin: 'user', createdAt: '2026-08-19', updatedAt: '2026-08-19' },
        },
        {
          id: 'e2',
          source: 'srv-b',
          target: 'srv-a',
          type: 'calls',
          provenance: { origin: 'user', createdAt: '2026-08-19', updatedAt: '2026-08-19' },
        },
      ],
    }

    const report = evaluateSystemHealth(cyclicModel)
    const cycleFinding = report.findings.find((f) => f.title.includes('Circular Dependency'))
    expect(cycleFinding).toBeDefined()
    expect(cycleFinding?.severity).toBe('critical')
    expect(cycleFinding?.affectedNodeIds).toEqual(expect.arrayContaining(['srv-a', 'srv-b']))
  })

  it('detects unowned components and flags completeness findings', () => {
    const unownedModel: SystemModel = {
      ...DEFAULT_RETAIL_SYSTEM_MODEL,
      nodes: [
        {
          id: 'orphan-1',
          type: 'service',
          label: 'Orphan Service',
          criticality: 'critical',
          status: 'active',
          owner: '',
          team: '',
          provenance: { origin: 'user', createdAt: '2026-08-19', updatedAt: '2026-08-19' },
        },
      ],
      edges: [],
    }

    const report = evaluateSystemHealth(unownedModel)
    const unownedFinding = report.findings.find((f) => f.title.includes('Unassigned Owner'))
    expect(unownedFinding).toBeDefined()
    expect(unownedFinding?.category).toBe('completeness')
    expect(unownedFinding?.affectedNodeIds).toContain('orphan-1')
  })
})
