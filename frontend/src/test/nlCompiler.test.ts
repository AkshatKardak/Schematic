import { describe, it, expect } from 'vitest'
import { compileNaturalLanguageToSystem } from '../lib/nlCompiler'

describe('nlCompiler pure engine', () => {
  it('compiles user, api gateway, service, and database from descriptive prompt', () => {
    const prompt = 'Customer sends order through api gateway to order service with postgres database and redis cache'
    const result = compileNaturalLanguageToSystem(prompt, 'Order Flow')

    expect(result.isOfflinePreview).toBe(true)
    expect(result.model.name).toBe('Order Flow')
    expect(result.summary.nodeCount).toBeGreaterThanOrEqual(4)

    // Verify recognized node types
    const nodeTypes = result.model.nodes.map((n) => n.type)
    expect(nodeTypes).toContain('user')
    expect(nodeTypes).toContain('api')
    expect(nodeTypes).toContain('service')
    expect(nodeTypes).toContain('database')

    // Verify confidence score is calculated
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0.7)
    expect(result.confidenceScore).toBeLessThanOrEqual(1.0)

    // Verify assumptions generated
    expect(result.assumptions.length).toBeGreaterThan(0)
  })

  it('handles sparse prompt and provides reasonable defaults', () => {
    const prompt = 'Simple microservice'
    const result = compileNaturalLanguageToSystem(prompt)

    expect(result.model.nodes.length).toBeGreaterThanOrEqual(1)
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0.5)
    expect(result.summary.nodeCount).toBe(result.model.nodes.length)
  })

  it('detects queue and event bus components', () => {
    const prompt = 'User submits task to rabbitmq queue and kafka stream'
    const result = compileNaturalLanguageToSystem(prompt)

    const nodeIds = result.model.nodes.map((n) => n.id)
    expect(nodeIds).toContain('node-queue-bus')
    expect(result.summary.identifiedServices).toContain('Message Broker / Event Stream')
  })
})
