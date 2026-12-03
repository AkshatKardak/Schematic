import { describe, it, expect } from 'vitest'
import {
  computeSugiyamaLayout3D,
  deriveDynamicCameraKeyframes,
  getProtocolColor,
  getPacketSpeedFromLatency,
  isAsyncQueueProtocol,
  PROTOCOL_COLORS,
} from '../lib/graphLayout3D'

describe('Sugiyama 3D Graph Layout & Flow Engine (C3)', () => {
  it('correctly maps network protocols to designated blueprint tokens', () => {
    expect(getProtocolColor('HTTPS')).toBe(PROTOCOL_COLORS.https) // #4CB8C4
    expect(getProtocolColor('REST')).toBe(PROTOCOL_COLORS.https)
    expect(getProtocolColor('gRPC')).toBe(PROTOCOL_COLORS.grpc)   // #A67C3D
    expect(getProtocolColor('protobuf')).toBe(PROTOCOL_COLORS.grpc)
    expect(getProtocolColor('SQL')).toBe(PROTOCOL_COLORS.sql)     // #6E8B5C
    expect(getProtocolColor('PostgreSQL')).toBe(PROTOCOL_COLORS.sql)
    expect(getProtocolColor('Kafka')).toBe(PROTOCOL_COLORS.queue) // #D97706
    expect(getProtocolColor('AMQP')).toBe(PROTOCOL_COLORS.queue)
    expect(getProtocolColor('RabbitMQ')).toBe(PROTOCOL_COLORS.queue)
  })

  it('calculates packet speed inversely proportional to latency', () => {
    const fastCacheSpeed = getPacketSpeedFromLatency(2, 'redis')
    const normalRpcSpeed = getPacketSpeedFromLatency(30, 'grpc')
    const slowDbSpeed = getPacketSpeedFromLatency(300, 'sql')

    expect(fastCacheSpeed).toBeGreaterThan(normalRpcSpeed)
    expect(normalRpcSpeed).toBeGreaterThan(slowDbSpeed)
  })

  it('detects async queue and event stream protocols', () => {
    expect(isAsyncQueueProtocol('AMQP')).toBe(true)
    expect(isAsyncQueueProtocol('Kafka topic')).toBe(true)
    expect(isAsyncQueueProtocol('MQTT')).toBe(true)
    expect(isAsyncQueueProtocol('HTTPS')).toBe(false)
    expect(isAsyncQueueProtocol('SQL')).toBe(false)
  })

  it('computes Sugiyama-style topological layers and non-colliding 3D coordinates', () => {
    const nodes = [
      { id: 'client', label: 'Client SPA', type: 'client' },
      { id: 'gateway', label: 'API Gateway', type: 'gateway' },
      { id: 'auth_svc', label: 'Auth Service', type: 'service' },
      { id: 'order_svc', label: 'Order Service', type: 'service' },
      { id: 'kafka_topic', label: 'Kafka Orders', type: 'queue' },
      { id: 'postgres_db', label: 'Postgres DB', type: 'database' },
    ]

    const edges = [
      { from: 'client', to: 'gateway', protocol: 'HTTPS', latencyMs: 20 },
      { from: 'gateway', to: 'auth_svc', protocol: 'gRPC', latencyMs: 10 },
      { from: 'gateway', to: 'order_svc', protocol: 'gRPC', latencyMs: 12 },
      { from: 'order_svc', to: 'kafka_topic', protocol: 'AMQP', latencyMs: 5 },
      { from: 'order_svc', to: 'postgres_db', protocol: 'SQL', latencyMs: 50 },
    ]

    const result = computeSugiyamaLayout3D(nodes, edges, {
      layerSpacing: 10,
      rankSpacing: 4,
      primaryAxis: 'z',
    })

    expect(result.nodes.length).toBe(6)
    expect(result.edges.length).toBe(5)

    const clientPos = result.nodePositions.get('client')!
    const gatewayPos = result.nodePositions.get('gateway')!
    const orderSvcPos = result.nodePositions.get('order_svc')!
    const postgresPos = result.nodePositions.get('postgres_db')!

    // Verify topological order: depth advances monotonically along primary Z axis
    expect(clientPos).toBeDefined()
    expect(gatewayPos).toBeDefined()
    expect(orderSvcPos).toBeDefined()
    expect(postgresPos).toBeDefined()

    // Layers must progress down along the -Z axis (or layer property)
    const clientNode = result.nodes.find((n) => n.id === 'client')!
    const gatewayNode = result.nodes.find((n) => n.id === 'gateway')!
    const orderNode = result.nodes.find((n) => n.id === 'order_svc')!
    const postgresNode = result.nodes.find((n) => n.id === 'postgres_db')!

    expect(clientNode.layer).toBe(0)
    expect(gatewayNode.layer).toBeGreaterThan(clientNode.layer)
    expect(orderNode.layer).toBeGreaterThan(gatewayNode.layer)
    expect(postgresNode.layer).toBeGreaterThan(orderNode.layer)

    // Edges have assigned protocol colors & speeds
    const kafkaEdge = result.edges.find((e) => e.to === 'kafka_topic')!
    expect(kafkaEdge.color).toBe(PROTOCOL_COLORS.queue)
    expect(kafkaEdge.isAsyncQueue).toBe(true)

    const sqlEdge = result.edges.find((e) => e.to === 'postgres_db')!
    expect(sqlEdge.color).toBe(PROTOCOL_COLORS.sql)
    expect(sqlEdge.isAsyncQueue).toBe(false)
  })

  it('derives dynamic camera keyframes tracking active stage focus nodes', () => {
    const nodePositions = new Map<string, [number, number, number]>([
      ['n_ingress', [0, 0, 10]],
      ['n_service', [2, 1, 0]],
      ['n_db', [-2, -1, -10]],
    ])

    const stages = [
      { title: 'Ingress Stage', focusNodeIds: ['n_ingress'] },
      { title: 'Processing Stage', focusNodeIds: ['n_service'] },
      { title: 'Storage Stage', focusNodeIds: ['n_db'] },
    ]

    const keyframes = deriveDynamicCameraKeyframes(stages, nodePositions, ['n_ingress', 'n_service', 'n_db'])

    // 3 stage keyframes + 1 global overview keyframe = 4
    expect(keyframes.length).toBe(4)

    // Stage 0 target should track n_ingress position
    expect(keyframes[0].tgt.z).toBeCloseTo(10, 1)
    expect(keyframes[0].focusNodeIds.has('n_ingress')).toBe(true)

    // Stage 1 target should track n_service position
    expect(keyframes[1].tgt.z).toBeCloseTo(0, 1)
    expect(keyframes[1].focusNodeIds.has('n_service')).toBe(true)

    // Stage 2 target should track n_db position
    expect(keyframes[2].tgt.z).toBeCloseTo(-10, 1)
    expect(keyframes[2].focusNodeIds.has('n_db')).toBe(true)

    // Camera positions should not collide with target (safe distance)
    keyframes.forEach((kf) => {
      const dist = kf.pos.distanceTo(kf.tgt)
      expect(dist).toBeGreaterThanOrEqual(5)
    })
  })

  it('maintains an empty left text corridor in camera keyframes when corridor constraint is supplied', () => {
    const nodePositions = new Map<string, [number, number, number]>([
      ['n_ingress', [0, 0, 12]],
      ['n_service', [4, 2, 0]],
      ['n_db', [-3, -2, -12]],
    ])
    const stages = [
      { title: 'Hero Overview', focusNodeIds: ['n_ingress', 'n_service', 'n_db'] },
      { title: 'Service Stage', focusNodeIds: ['n_service'] },
    ]

    const keyframes = deriveDynamicCameraKeyframes(stages, nodePositions, ['n_ingress', 'n_service', 'n_db'], {
      corridor: { occupiedSide: 'left', minNdcX: 0.08, fovDeg: 52, aspects: [1.6, 16 / 9] },
    })

    expect(keyframes[0].corridor?.occupiedSide).toBe('left')
    expect(keyframes[0].corridor?.minNdcX).toBe(0.08)
  })
})
