import { describe, it, expect } from 'vitest'
import { runResilienceSimulation } from '../lib/simulationEngine'
import { DEFAULT_RETAIL_SYSTEM_MODEL } from '../lib/systemModel'

describe('simulationEngine pure engine', () => {
  it('correctly simulates slow-network condition on retail model', () => {
    const result = runResilienceSimulation(
      DEFAULT_RETAIL_SYSTEM_MODEL,
      'scen-low-stock',
      'slow-network'
    )

    expect(result.condition).toBe('slow-network')
    expect(result.degradedSteps.length).toBeGreaterThan(0)
    expect(result.timelineTranscript.length).toBeGreaterThan(0)
    expect(result.recommendations.some((r) => r.toLowerCase().includes('latency') || r.toLowerCase().includes('optimistic'))).toBe(true)
  })

  it('correctly simulates database-failure condition and flags broken steps', () => {
    const result = runResilienceSimulation(
      DEFAULT_RETAIL_SYSTEM_MODEL,
      'scen-low-stock',
      'database-failure'
    )

    expect(result.condition).toBe('database-failure')
    expect(result.brokenSteps.length).toBeGreaterThan(0)
    expect(result.findings.some((f) => f.severity === 'high')).toBe(true)
  })

  it('returns safe fallback when scenario does not exist in model', () => {
    const emptyModel = {
      ...DEFAULT_RETAIL_SYSTEM_MODEL,
      scenarios: [],
    }
    const result = runResilienceSimulation(emptyModel, 'non-existent', 'offline')

    expect(result.brokenSteps).toEqual([])
    expect(result.recommendations).toContain('Define at least one scenario before running simulation.')
  })
})
