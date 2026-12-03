/**
 * SceneBuilderPreview.tsx — Interactive CAD Architecture Studio Preview
 * ─────────────────────────────────────────────────────────────────────
 * High-impact, living 3D/CAD studio viewport preview for systems engineers:
 * - 4 Rich Architectural Topologies (Fintech Pipeline, Event Mesh, Multi-Region Consensus, Canary Routing)
 * - Multi-Zone Subnet Enclosures (Edge Ingress DMZ, Private VPC Mesh, Multi-AZ Data Tier)
 * - Industrial Component Cards with micro-glyphs, live metrics, and protocol badges
 * - Protocol-colored dual-rail conduits (#4CB8C4 HTTPS, #A67C3D gRPC, #6E8B5C SQL, #D97706 AMQP)
 * - Animated data packet streams with frame-independent Catmull-Rom curves
 * - Interactive Chaos Injection (circuit breaker trip & auto-reroute to DLQ)
 * - Live Traffic Surge Switcher (1,250 RPS <-> 10,000 RPS)
 * - Automated Trace Walkthrough player (cycles nodes with real-time HUD telemetry)
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import useReducedMotion from '../hooks/useReducedMotion'

interface SceneBuilderPreviewProps {
  className?: string
  stageCount?: number
}

interface StudioNode {
  id: string
  num: string
  title: string
  sublabel: string
  type: 'Gateway' | 'Security' | 'Queue' | 'Service' | 'Database' | 'Cache'
  zone: 'dmz' | 'vpc' | 'data'
  x: number
  y: number
  protocol: 'HTTPS' | 'gRPC' | 'SQL' | 'AMQP'
  latency: string
  p99: string
  status: 'optimal' | 'warning' | 'alert'
  connections: string[]
  memory: string
  throughput: string
  specSnippet: string
}

const TOPOLOGY_DATA: Record<string, StudioNode[]> = {
  linear_pipeline: [
    {
      id: 'node-gw',
      num: '01',
      title: 'Cloudflare Edge Gateway',
      sublabel: 'TLS 1.3 & WAF Edge Limiter',
      type: 'Gateway',
      zone: 'dmz',
      x: 100,
      y: 165,
      protocol: 'HTTPS',
      latency: '4ms',
      p99: '8ms',
      status: 'optimal',
      connections: ['node-sec'],
      memory: '256 MB',
      throughput: '14.2k rps',
      specSnippet: 'envoy.ingress.v3: TLS_AES_256_GCM_SHA384, rate_limit: 5000 rps',
    },
    {
      id: 'node-sec',
      num: '02',
      title: 'JWT & Rate Limit Sentry',
      sublabel: 'OIDC Asymmetric Verification',
      type: 'Security',
      zone: 'dmz',
      x: 235,
      y: 110,
      protocol: 'gRPC',
      latency: '2ms',
      p99: '5ms',
      status: 'optimal',
      connections: ['node-queue', 'node-cache'],
      memory: '384 MB',
      throughput: '12.8k rps',
      specSnippet: 'auth.sentry.jwt: RS256, jwks_cache_ttl: 300s, claims: [sub, exp, iss]',
    },
    {
      id: 'node-cache',
      num: '03',
      title: 'Redis Cluster Session Lock',
      sublabel: 'Distributed Redlock Mutex',
      type: 'Cache',
      zone: 'vpc',
      x: 375,
      y: 220,
      protocol: 'HTTPS',
      latency: '1ms',
      p99: '3ms',
      status: 'optimal',
      connections: ['node-worker'],
      memory: '1.2 GB',
      throughput: '28.4k ops',
      specSnippet: 'redis.cluster: 3-master 3-replica, evict: allkeys-lru, maxmemory: 2gb',
    },
    {
      id: 'node-queue',
      num: '04',
      title: 'Kafka Partitioned Stream',
      sublabel: 'Persistent Order Events Log',
      type: 'Queue',
      zone: 'vpc',
      x: 375,
      y: 110,
      protocol: 'AMQP',
      latency: '7ms',
      p99: '14ms',
      status: 'optimal',
      connections: ['node-worker'],
      memory: '4.8 GB',
      throughput: '42.1k msg/s',
      specSnippet: 'kafka.topic.orders: partitions=12, replication=3, retention=7d, ack=all',
    },
    {
      id: 'node-worker',
      num: '05',
      title: 'Order Orchestration Svc',
      sublabel: 'Stateless Go Worker Cluster',
      type: 'Service',
      zone: 'vpc',
      x: 520,
      y: 165,
      protocol: 'gRPC',
      latency: '12ms',
      p99: '22ms',
      status: 'optimal',
      connections: ['node-db'],
      memory: '512 MB',
      throughput: '8.4k req/s',
      specSnippet: 'service.orders.go: concurrency=64, pool_max=200, circuit_breaker: on',
    },
    {
      id: 'node-db',
      num: '06',
      title: 'PostgreSQL ACID Primary',
      sublabel: 'Multi-AZ WAL Replication',
      type: 'Database',
      zone: 'data',
      x: 665,
      y: 165,
      protocol: 'SQL',
      latency: '26ms',
      p99: '42ms',
      status: 'optimal',
      connections: [],
      memory: '8.0 GB',
      throughput: '3.6k iops',
      specSnippet: 'postgres.primary: wal_level=logical, max_connections=400, sync_replica=2',
    },
  ],
  hub_spoke: [
    {
      id: 'node-hub',
      num: '01',
      title: 'Central Kafka Event Hub',
      sublabel: 'Unified Event Bus Mesh',
      type: 'Queue',
      zone: 'vpc',
      x: 385,
      y: 165,
      protocol: 'AMQP',
      latency: '5ms',
      p99: '11ms',
      status: 'optimal',
      connections: ['node-gw', 'node-auth', 'node-order', 'node-telemetry'],
      memory: '8.0 GB',
      throughput: '64.0k msg/s',
      specSnippet: 'event.hub.kafka: zstd compression, idempotence=true, acks=all',
    },
    {
      id: 'node-gw',
      num: '02',
      title: 'Edge Ingress Gateway',
      sublabel: 'Global CDN TLS Termination',
      type: 'Gateway',
      zone: 'dmz',
      x: 130,
      y: 100,
      protocol: 'HTTPS',
      latency: '3ms',
      p99: '6ms',
      status: 'optimal',
      connections: ['node-hub'],
      memory: '256 MB',
      throughput: '18.0k rps',
      specSnippet: 'ingress.proxy: HTTP/2 & HTTP/3 edge terminating reverse proxy',
    },
    {
      id: 'node-auth',
      num: '03',
      title: 'Keycloak SSO Sentry',
      sublabel: 'Zero-Trust Token Authority',
      type: 'Security',
      zone: 'dmz',
      x: 130,
      y: 230,
      protocol: 'gRPC',
      latency: '4ms',
      p99: '8ms',
      status: 'optimal',
      connections: ['node-hub'],
      memory: '512 MB',
      throughput: '9.2k rps',
      specSnippet: 'iam.keycloak: RS256 token validation with redis session revocation',
    },
    {
      id: 'node-order',
      num: '04',
      title: 'Transactional Worker',
      sublabel: 'Order Lifecycle State Machine',
      type: 'Service',
      zone: 'vpc',
      x: 640,
      y: 100,
      protocol: 'gRPC',
      latency: '14ms',
      p99: '26ms',
      status: 'optimal',
      connections: ['node-hub'],
      memory: '1.0 GB',
      throughput: '6.4k rps',
      specSnippet: 'orders.fulfillment: temporal state machine orchestration',
    },
    {
      id: 'node-telemetry',
      num: '05',
      title: 'ClickHouse OLAP Ingest',
      sublabel: 'Real-Time Columnar Ingest',
      type: 'Database',
      zone: 'data',
      x: 640,
      y: 230,
      protocol: 'SQL',
      latency: '22ms',
      p99: '38ms',
      status: 'optimal',
      connections: ['node-hub'],
      memory: '16 GB',
      throughput: '120k rows/s',
      specSnippet: 'clickhouse.olap: vectorized partition indexing, 100k events/sec',
    },
  ],
  warehouse_grid: [
    {
      id: 'node-us-east',
      num: '01',
      title: 'US-East Leader Node',
      sublabel: 'Raft Consensus Coordinator',
      type: 'Database',
      zone: 'dmz',
      x: 160,
      y: 110,
      protocol: 'SQL',
      latency: '2ms',
      p99: '5ms',
      status: 'optimal',
      connections: ['node-us-west', 'node-eu-central'],
      memory: '16 GB',
      throughput: '22.0k tps',
      specSnippet: 'raft.consensus.us-east: leader epoch=14, term=8, heartbeat=50ms',
    },
    {
      id: 'node-us-west',
      num: '02',
      title: 'US-West Active Mirror',
      sublabel: 'Async Quorum Replicant',
      type: 'Database',
      zone: 'dmz',
      x: 160,
      y: 220,
      protocol: 'SQL',
      latency: '24ms',
      p99: '35ms',
      status: 'optimal',
      connections: ['node-eu-central', 'node-ap-south'],
      memory: '16 GB',
      throughput: '18.5k tps',
      specSnippet: 'raft.replica.us-west: log_lag=0, commit_index=841920',
    },
    {
      id: 'node-eu-central',
      num: '03',
      title: 'EU-Central Master',
      sublabel: 'GDPR Local Shard Master',
      type: 'Database',
      zone: 'vpc',
      x: 440,
      y: 110,
      protocol: 'SQL',
      latency: '45ms',
      p99: '70ms',
      status: 'optimal',
      connections: ['node-ap-south'],
      memory: '16 GB',
      throughput: '14.0k tps',
      specSnippet: 'raft.replica.eu-central: eu_region_residency=strict, commit_index=841920',
    },
    {
      id: 'node-ap-south',
      num: '04',
      title: 'AP-South Regional Replica',
      sublabel: 'Low-Latency Read Mirror',
      type: 'Database',
      zone: 'data',
      x: 640,
      y: 165,
      protocol: 'SQL',
      latency: '60ms',
      p99: '85ms',
      status: 'optimal',
      connections: [],
      memory: '12 GB',
      throughput: '10.2k tps',
      specSnippet: 'postgres.read_replica: streaming_replication_delay < 100ms',
    },
  ],
  branching: [
    {
      id: 'node-gw',
      num: '01',
      title: 'Envoy Weighted Ingress',
      sublabel: 'Canary Traffic Splitter 90/10',
      type: 'Gateway',
      zone: 'dmz',
      x: 120,
      y: 165,
      protocol: 'HTTPS',
      latency: '3ms',
      p99: '6ms',
      status: 'optimal',
      connections: ['node-primary', 'node-canary'],
      memory: '256 MB',
      throughput: '24.0k rps',
      specSnippet: 'envoy.canary: primary=90%, experimental_canary=10%, outlier_detect=on',
    },
    {
      id: 'node-primary',
      num: '02',
      title: 'Billing Svc (v2.4 Stable)',
      sublabel: 'High-Throughput Stripe Svc',
      type: 'Service',
      zone: 'vpc',
      x: 380,
      y: 100,
      protocol: 'gRPC',
      latency: '15ms',
      p99: '28ms',
      status: 'optimal',
      connections: ['node-settle'],
      memory: '512 MB',
      throughput: '7.8k rps',
      specSnippet: 'payment.stable.v2: pci_dss_compliant, token_vault: hashicorp',
    },
    {
      id: 'node-canary',
      num: '03',
      title: 'Billing Svc (v3.0 Rust)',
      sublabel: 'Zero-Copy Protobuf Stream',
      type: 'Service',
      zone: 'vpc',
      x: 380,
      y: 230,
      protocol: 'gRPC',
      latency: '6ms',
      p99: '14ms',
      status: 'optimal',
      connections: ['node-settle', 'node-dlq'],
      memory: '192 MB',
      throughput: '1.2k rps',
      specSnippet: 'payment.canary.v3: rust_transport, zero_alloc_deserialization',
    },
    {
      id: 'node-settle',
      num: '04',
      title: 'ACID Settlement DB',
      sublabel: 'Two-Phase Commit Bookkeeper',
      type: 'Database',
      zone: 'data',
      x: 640,
      y: 100,
      protocol: 'SQL',
      latency: '32ms',
      p99: '52ms',
      status: 'optimal',
      connections: [],
      memory: '12 GB',
      throughput: '4.2k iops',
      specSnippet: 'ledger.acid: strict_serializable, two_phase_commit_engine',
    },
    {
      id: 'node-dlq',
      num: '05',
      title: 'Dead-Letter Queue (DLQ)',
      sublabel: 'Circuit Breaker Fallback',
      type: 'Queue',
      zone: 'data',
      x: 640,
      y: 230,
      protocol: 'AMQP',
      latency: '5ms',
      p99: '10ms',
      status: 'warning',
      connections: [],
      memory: '2.0 GB',
      throughput: '140 msg/s',
      specSnippet: 'queue.dlq: auto_retry_backoff=exponential, max_attempts=5',
    },
  ],
}

// Micro-glyph icons for architecture types
function NodeGlyph({ type, color }: { type: StudioNode['type']; color: string }) {
  switch (type) {
    case 'Gateway':
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke={color} strokeWidth="1.5">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 2v12M2 8h12" />
        </svg>
      )
    case 'Security':
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke={color} strokeWidth="1.5">
          <path d="M8 2L3 4v5c0 3.5 5 5 5 5s5-1.5 5-5V4l-5-2z" />
          <path d="M6.5 8l1.5 1.5 2.5-2.5" />
        </svg>
      )
    case 'Queue':
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke={color} strokeWidth="1.5">
          <rect x="2" y="4" width="12" height="8" rx="2" />
          <circle cx="5" cy="8" r="1" fill={color} />
          <circle cx="8" cy="8" r="1" fill={color} />
          <circle cx="11" cy="8" r="1" fill={color} />
        </svg>
      )
    case 'Cache':
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke={color} strokeWidth="1.5">
          <path d="M9 2L4 9h5l-2 5 7-8H9l2-4z" />
        </svg>
      )
    case 'Service':
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke={color} strokeWidth="1.5">
          <path d="M8 2l5 3v6l-5 3-5-3V5l5-3z" />
          <circle cx="8" cy="8" r="2" fill={color} />
        </svg>
      )
    case 'Database':
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke={color} strokeWidth="1.5">
          <ellipse cx="8" cy="4.5" rx="5" ry="2" />
          <path d="M3 4.5v7c0 1.1 2.2 2 5 2s5-.9 5-2v-7" />
          <path d="M3 8c0 1.1 2.2 2 5 2s5-.9 5-2" />
        </svg>
      )
  }
}

export const SceneBuilderPreview: React.FC<SceneBuilderPreviewProps> = ({
  className = '',
}) => {
  const [selectedTopology, setSelectedTopology] = useState<keyof typeof TOPOLOGY_DATA>('linear_pipeline')
  const [activeNodeId, setActiveNodeId] = useState<string>('node-queue')
  const [isSimulating, setIsSimulating] = useState(true)
  const [trafficLoad, setTrafficLoad] = useState<'normal' | 'surge'>('normal')
  const [chaosInjected, setChaosInjected] = useState(false)
  const [autoTrace, setAutoTrace] = useState(true)
  const reducedMotion = useReducedMotion()

  const currentNodes = TOPOLOGY_DATA[selectedTopology] || TOPOLOGY_DATA.linear_pipeline
  const activeNode = currentNodes.find((n) => n.id === activeNodeId) || currentNodes[0]

  // Automated stage tracer player: cycles through nodes every 3 seconds if active
  useEffect(() => {
    if (!autoTrace || !isSimulating || reducedMotion) return
    const interval = setInterval(() => {
      setActiveNodeId((curr) => {
        const idx = currentNodes.findIndex((n) => n.id === curr)
        const nextIdx = (idx + 1) % currentNodes.length
        return currentNodes[nextIdx].id
      })
    }, 3200)
    return () => clearInterval(interval)
  }, [autoTrace, isSimulating, currentNodes, reducedMotion])

  // Conduits list for the current topology
  const conduits = useMemo(() => {
    const list: { from: StudioNode; to: StudioNode; protocol: string }[] = []
    currentNodes.forEach((node) => {
      node.connections.forEach((targetId) => {
        const target = currentNodes.find((n) => n.id === targetId)
        if (target) {
          list.push({ from: node, to: target, protocol: node.protocol })
        }
      })
    })
    return list
  }, [currentNodes])

  // Protocol colors matching industrial blueprint specification
  const getProtocolColor = useCallback((proto: string) => {
    switch (proto) {
      case 'HTTPS': return '#4CB8C4' // Signal Cyan
      case 'gRPC':  return '#A67C3D' // Precision Brass
      case 'SQL':   return '#6E8B5C' // Olive Database
      case 'AMQP':  return '#D97706' // Amber Event Stream
      default:      return '#C9D6E3'
    }
  }, [])

  return (
    <section
      id="scene-builder-preview"
      aria-label="Scene Builder CAD Studio Preview"
      className={`relative z-20 py-24 md:py-32 px-6 md:px-12 bg-transparent border-t border-chalk-line/15 text-blueprint-paper ${className}`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header in Translucent Panel */}
        <div className="mb-10 rounded-sm bg-blueprint-ink/75 backdrop-blur-md border border-chalk-line/15 p-6 sm:p-8">
          <div className="flex items-center gap-6 mb-3">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass font-bold whitespace-nowrap">
              SCENE BUILDER STUDIO
            </p>
            <span className="flex-1 h-px bg-chalk-line/15" />
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2 className="font-heading text-3xl md:text-5xl font-bold uppercase tracking-tight text-chalk-line max-w-3xl">
                A Studio Built for Systems Engineers.
              </h2>
              <p className="font-body text-sm text-chalk-line/80 max-w-xl mt-3 leading-relaxed">
                Stage your architecture visually. Automated Catmull-Rom routing, live chaos injection, and one-box AI generation eliminate manual keyframing.
              </p>
            </div>
            <Link
              to="/register"
              className="btn-brass text-xs py-2.5 px-6 font-bold uppercase tracking-widest shrink-0 shadow-lg hover:shadow-brass/20"
            >
              Launch Studio Sandbox →
            </Link>
          </div>
        </div>

        {/* CAD Studio Interactive Viewport Frame */}
        <div
          className="rounded border border-chalk-line/25 bg-[#050C16] shadow-[0_20px_50px_rgba(0,0,0,0.6)] overflow-hidden"
          data-testid="scene-builder-preview"
        >
          {/* Top Workbench App Bar */}
          <div className="border-b border-chalk-line/15 bg-blueprint-ink/95 px-5 py-3 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="relative flex h-2.5 w-2.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${chaosInjected ? 'bg-red-400' : trafficLoad === 'surge' ? 'bg-amber-400' : 'bg-signal-cyan'}`} />
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${chaosInjected ? 'bg-red-500' : trafficLoad === 'surge' ? 'bg-amber-500' : 'bg-signal-cyan'}`} />
              </span>
              <span className="font-bold text-chalk-line uppercase tracking-wider">
                SCHEMATIC CAD STUDIO // LIVE STAGE VIEW
              </span>
              <span className="hidden sm:inline-block text-chalk-line/30">|</span>
              <span className="hidden sm:inline-block text-brass font-semibold">
                TOPOLOGY: {selectedTopology.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              {/* Auto-Trace Player Toggle */}
              <button
                type="button"
                onClick={() => setAutoTrace((a) => !a)}
                className={`px-2.5 py-1 rounded-sm border text-[10px] uppercase font-bold tracking-wider transition-all ${
                  autoTrace
                    ? 'border-brass bg-brass/15 text-brass'
                    : 'border-chalk-line/20 text-chalk-line/40'
                }`}
                title="Automatically step through architecture stages"
              >
                {autoTrace ? '▶ TRACE: ACTIVE' : '⏸ TRACE: PAUSED'}
              </button>

              {/* Chaos Injection Toggle */}
              <button
                type="button"
                onClick={() => setChaosInjected((c) => !c)}
                className={`px-2.5 py-1 rounded-sm border text-[10px] uppercase font-bold tracking-wider transition-all ${
                  chaosInjected
                    ? 'border-red-500 bg-red-500/20 text-red-300 shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                    : 'border-chalk-line/20 bg-blueprint-ink text-chalk-line/70 hover:border-red-400/50 hover:text-red-300'
                }`}
                title="Simulate network partition and trigger circuit breaker failover"
              >
                {chaosInjected ? '💥 CHAOS: INJECTED' : 'INJECT CHAOS'}
              </button>

              {/* Traffic Surge Switcher */}
              <button
                type="button"
                onClick={() => setTrafficLoad((t) => (t === 'normal' ? 'surge' : 'normal'))}
                className={`px-2.5 py-1 rounded-sm border text-[10px] uppercase font-bold tracking-wider transition-all ${
                  trafficLoad === 'surge'
                    ? 'border-amber-500 bg-amber-500/20 text-amber-300 shadow-[0_0_12px_rgba(217,119,6,0.4)]'
                    : 'border-chalk-line/20 bg-blueprint-ink text-chalk-line/70 hover:border-chalk-line/40'
                }`}
                title="Toggle between normal load and 10,000 req/s surge traffic"
              >
                {trafficLoad === 'surge' ? '⚡ SURGE: 10,000 RPS' : 'LOAD: 1,250 RPS'}
              </button>

              {/* Simulation Pause / Play */}
              <button
                type="button"
                onClick={() => setIsSimulating((s) => !s)}
                className={`px-2.5 py-1 rounded-sm border text-[10px] uppercase font-bold tracking-wider transition-all ${
                  isSimulating
                    ? 'border-signal-cyan bg-signal-cyan/15 text-signal-cyan'
                    : 'border-chalk-line/20 text-chalk-line/40'
                }`}
              >
                {isSimulating ? 'SIM: ON' : 'PAUSED'}
              </button>

              <span className={`hidden md:inline-flex text-[10px] font-semibold px-2.5 py-1 rounded-sm border ${
                chaosInjected
                  ? 'border-red-500/40 bg-red-500/10 text-red-400'
                  : 'border-olive-success/30 bg-olive-success/10 text-olive-success'
              }`}>
                {chaosInjected ? 'HEALTH: 64/100 (DEGRADED)' : 'HEALTH: 98/100'}
              </span>
            </div>
          </div>

          {/* Main CAD Studio Layout: Left Stages List + Center 3D/CAD Viewport */}
          <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] min-h-[480px]">
            {/* Left Outliner Sidebar */}
            <div className="border-r border-chalk-line/15 bg-blueprint-ink/80 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-chalk-line/15 text-[10px] font-mono uppercase tracking-wider text-chalk-line/40 font-bold">
                  <span>STAGE SEQUENCE</span>
                  <span>LATENCY</span>
                </div>

                <div className="space-y-1.5">
                  {currentNodes.map((n) => {
                    const isActive = n.id === activeNode.id
                    const isFailing = chaosInjected && n.num === '02'
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setActiveNodeId(n.id)
                          setAutoTrace(false)
                        }}
                        className={`w-full text-left p-2.5 rounded border transition-all text-xs font-mono group ${
                          isFailing
                            ? 'border-red-500 bg-red-500/20 text-red-300 animate-pulse'
                            : isActive
                            ? 'border-signal-cyan bg-signal-cyan/15 text-signal-cyan font-bold shadow-[0_0_15px_rgba(76,184,196,0.15)]'
                            : 'border-chalk-line/10 bg-blueprint-ink/40 text-chalk-line/70 hover:border-chalk-line/30 hover:bg-blueprint-ink/70'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] uppercase tracking-wider text-brass font-semibold flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: getProtocolColor(n.protocol) }} />
                            {n.num} // {n.type}
                          </span>
                          <span className={`text-[10px] font-bold ${isFailing ? 'text-red-400' : isActive ? 'text-signal-cyan' : 'text-chalk-line/50'}`}>
                            {isFailing ? 'TIMEOUT' : n.latency}
                          </span>
                        </div>
                        <div className="font-semibold text-chalk-line text-xs truncate">
                          {n.title}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Topology Pattern Switcher */}
              <div className="border-t border-chalk-line/15 pt-3 mt-4 text-[10px] font-mono">
                <span className="text-chalk-line/50 block mb-2 uppercase font-bold tracking-wider">
                  Topology Curve:
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(TOPOLOGY_DATA) as (keyof typeof TOPOLOGY_DATA)[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setSelectedTopology(t)
                        setActiveNodeId(TOPOLOGY_DATA[t][0].id)
                      }}
                      className={`px-2 py-1.5 rounded border uppercase text-[9px] font-semibold transition-all truncate text-center ${
                        selectedTopology === t
                          ? 'border-brass bg-brass text-blueprint-ink font-bold shadow-sm'
                          : 'border-chalk-line/15 text-chalk-line/60 hover:border-chalk-line/35 hover:text-white'
                      }`}
                    >
                      {t.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Center: High-Density Interactive CAD Blueprint Canvas */}
            <div className="relative bg-[#050C16] p-6 flex flex-col justify-between overflow-hidden select-none">
              {/* Technical Blueprint Coordinate Grid */}
              <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none" aria-hidden="true">
                <defs>
                  <pattern id="cad-grid-lg" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#4CB8C4" strokeWidth="0.4" />
                    <circle cx="0" cy="0" r="1.2" fill="#4CB8C4" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#cad-grid-lg)" />
              </svg>

              {/* Viewport Top Coordinate Readout & Active Diagnostic Banner */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-[10px] font-mono text-chalk-line/60 border-b border-chalk-line/10 pb-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-signal-cyan font-bold">CAMERA: PERSPECTIVE [60° FOV]</span>
                  <span>·</span>
                  <span>COORDINATES: X: {activeNode.x * 2} Y: {activeNode.y} Z: -8.0</span>
                  <span>·</span>
                  <span className="text-brass">FOCUS: {activeNode.title}</span>
                </div>
                <div className="flex items-center gap-2">
                  {chaosInjected && (
                    <span className="px-2 py-0.5 rounded bg-red-500/20 border border-red-500/40 text-red-300 font-bold animate-pulse">
                      FAILOVER ACTIVE → DLQ REROUTE
                    </span>
                  )}
                  <span className="text-chalk-line/30">PROTOCOL:</span>
                  <span
                    className="font-bold px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider"
                    style={{
                      color: getProtocolColor(activeNode.protocol),
                      backgroundColor: `${getProtocolColor(activeNode.protocol)}15`,
                      border: `1px solid ${getProtocolColor(activeNode.protocol)}40`,
                    }}
                  >
                    {activeNode.protocol}
                  </span>
                </div>
              </div>

              {/* Dynamic 2D/3D Architecture Studio Vector Canvas */}
              <div className="relative z-10 my-4 flex items-center justify-center min-h-[300px]">
                <svg
                  viewBox="0 0 780 330"
                  className="w-full h-auto drop-shadow-[0_0_35px_rgba(76,184,196,0.18)]"
                  fill="none"
                  role="img"
                  aria-label="3D CAD Architecture Topology Diagram"
                >
                  <defs>
                    {/* Radial Glows */}
                    <radialGradient id="node-active-glow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={getProtocolColor(activeNode.protocol)} stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#050C16" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="chaos-glow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#EF4444" stopOpacity="0.6" />
                      <stop offset="100%" stopColor="#050C16" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* ── Subnet & Architecture Security Zones ── */}
                  {/* Zone 1: Public Ingress DMZ */}
                  <g className="opacity-70">
                    <rect
                      x="25"
                      y="30"
                      width="200"
                      height="270"
                      rx="4"
                      fill="#07172B"
                      fillOpacity="0.35"
                      stroke="#4CB8C4"
                      strokeWidth="0.8"
                      strokeDasharray="4 4"
                    />
                    <text x="35" y="48" fill="#4CB8C4" fontSize="8" fontFamily="monospace" fontWeight="bold">
                      [ZONE 01 // PUBLIC INGRESS DMZ]
                    </text>
                    <text x="35" y="58" fill="#4CB8C4" fontSize="6.5" fontFamily="monospace" opacity="0.6">
                      VPC CIDR: 198.51.100.0/24 · EDGE TLS 1.3
                    </text>
                  </g>

                  {/* Zone 2: Private Compute & Message Mesh */}
                  <g className="opacity-70">
                    <rect
                      x="255"
                      y="30"
                      width="280"
                      height="270"
                      rx="4"
                      fill="#081A32"
                      fillOpacity="0.35"
                      stroke="#A67C3D"
                      strokeWidth="0.8"
                      strokeDasharray="4 4"
                    />
                    <text x="265" y="48" fill="#A67C3D" fontSize="8" fontFamily="monospace" fontWeight="bold">
                      [ZONE 02 // PRIVATE WORKER &amp; BUS MESH]
                    </text>
                    <text x="265" y="58" fill="#A67C3D" fontSize="6.5" fontFamily="monospace" opacity="0.6">
                      K8S NAMESPACE: PROD-CORE · mTLS STRICT
                    </text>
                  </g>

                  {/* Zone 3: Isolated Persistence Tier */}
                  <g className="opacity-70">
                    <rect
                      x="565"
                      y="30"
                      width="190"
                      height="270"
                      rx="4"
                      fill="#07192C"
                      fillOpacity="0.35"
                      stroke="#6E8B5C"
                      strokeWidth="0.8"
                      strokeDasharray="4 4"
                    />
                    <text x="575" y="48" fill="#6E8B5C" fontSize="8" fontFamily="monospace" fontWeight="bold">
                      [ZONE 03 // MULTI-AZ DATA TIER]
                    </text>
                    <text x="575" y="58" fill="#6E8B5C" fontSize="6.5" fontFamily="monospace" opacity="0.6">
                      STORAGE: ENCRYPTED AT REST · WAL SYNC
                    </text>
                  </g>

                  {/* Active Node Ambient Aura */}
                  <circle
                    cx={activeNode.x}
                    cy={activeNode.y}
                    r="85"
                    fill={chaosInjected && activeNode.num === '02' ? 'url(#chaos-glow)' : 'url(#node-active-glow)'}
                  />

                  {/* ── Conduits (Multi-Rail Network Lines) ── */}
                  {conduits.map((c, i) => {
                    const isConnectedToActive = c.from.id === activeNode.id || c.to.id === activeNode.id
                    const strokeColor = getProtocolColor(c.protocol)
                    const isTripped = chaosInjected && c.from.num === '02'

                    // Smooth curve using cubic Bezier
                    const midX = (c.from.x + c.to.x) / 2
                    const pathD = `M ${c.from.x} ${c.from.y} C ${midX} ${c.from.y}, ${midX} ${c.to.y}, ${c.to.x} ${c.to.y}`

                    return (
                      <g key={`conduit-${i}`}>
                        {/* Outer Glow Halo on active conduits */}
                        {isConnectedToActive && (
                          <path
                            d={pathD}
                            stroke={isTripped ? '#EF4444' : strokeColor}
                            strokeWidth="5"
                            strokeOpacity="0.25"
                            fill="none"
                          />
                        )}

                        {/* Conduit Core Path */}
                        <path
                          d={pathD}
                          stroke={isTripped ? '#EF4444' : isConnectedToActive ? strokeColor : '#1E354C'}
                          strokeWidth={isConnectedToActive ? 2.5 : 1.2}
                          strokeDasharray={isTripped ? '4 4' : isConnectedToActive ? 'none' : '4 4'}
                          strokeLinecap="round"
                          fill="none"
                          opacity={isConnectedToActive ? 0.95 : 0.4}
                        />

                        {/* Protocol Tag on Conduits */}
                        {isConnectedToActive && (
                          <g transform={`translate(${midX}, ${(c.from.y + c.to.y) / 2})`}>
                            <rect
                              x="-20"
                              y="-8"
                              width="40"
                              height="16"
                              rx="2"
                              fill="#071320"
                              stroke={isTripped ? '#EF4444' : strokeColor}
                              strokeWidth="1"
                            />
                            <text
                              x="0"
                              y="3.5"
                              textAnchor="middle"
                              fill={isTripped ? '#EF4444' : strokeColor}
                              fontSize="7.5"
                              fontFamily="monospace"
                              fontWeight="bold"
                            >
                              {isTripped ? 'ERR 504' : c.protocol}
                            </text>
                          </g>
                        )}
                      </g>
                    )
                  })}

                  {/* ── Chaos Failover Conduit (Dashed Red Line to DLQ / Backup) ── */}
                  {chaosInjected && (
                    <g>
                      <path
                        d="M 235 110 C 375 60, 520 60, 640 230"
                        stroke="#EF4444"
                        strokeWidth="2"
                        strokeDasharray="6 4"
                        strokeLinecap="round"
                        fill="none"
                      >
                        {!reducedMotion && (
                          <animate
                            attributeName="stroke-dashoffset"
                            from="20"
                            to="0"
                            dur="0.8s"
                            repeatCount="indefinite"
                          />
                        )}
                      </path>
                      <rect x="410" y="52" width="70" height="15" rx="2" fill="#7F1D1D" stroke="#EF4444" strokeWidth="0.8" />
                      <text x="445" y="63" textAnchor="middle" fill="#FCA5A5" fontSize="7" fontFamily="monospace" fontWeight="bold">
                        ⚡ CIR_BREAK_FAILOVER
                      </text>
                    </g>
                  )}

                  {/* ── Animated Data Packets Along Conduits ── */}
                  {isSimulating && !reducedMotion && conduits.map((c, i) => {
                    const isConnected = c.from.id === activeNode.id || c.to.id === activeNode.id
                    const dur = trafficLoad === 'surge' ? '0.9s' : '2.0s'
                    const color = getProtocolColor(c.protocol)
                    const midX = (c.from.x + c.to.x) / 2
                    const pathD = `M ${c.from.x} ${c.from.y} C ${midX} ${c.from.y}, ${midX} ${c.to.y}, ${c.to.x} ${c.to.y}`

                    return (
                      <g key={`packet-${i}`}>
                        <circle r={isConnected ? 3.5 : 2} fill={color} opacity={isConnected ? 1.0 : 0.6}>
                          <animateMotion
                            path={pathD}
                            dur={dur}
                            repeatCount="indefinite"
                            begin={`${(i * 0.28) % 2}s`}
                          />
                        </circle>
                      </g>
                    )
                  })}

                  {/* ── Architecture Nodes (Engineered CAD Cards) ── */}
                  {currentNodes.map((n) => {
                    const isSelected = n.id === activeNode.id
                    const nodeColor = getProtocolColor(n.protocol)
                    const isTripped = chaosInjected && n.num === '02'
                    const cardW = 116
                    const cardH = 50
                    const cardX = n.x - cardW / 2
                    const cardY = n.y - cardH / 2

                    return (
                      <g
                        key={n.id}
                        onClick={() => {
                          setActiveNodeId(n.id)
                          setAutoTrace(false)
                        }}
                        className="cursor-pointer transition-transform duration-200"
                      >
                        {/* Selected HUD Crosshair & Reticle */}
                        {isSelected && (
                          <>
                            <rect
                              x={cardX - 5}
                              y={cardY - 5}
                              width={cardW + 10}
                              height={cardH + 10}
                              rx="6"
                              fill="none"
                              stroke={isTripped ? '#EF4444' : nodeColor}
                              strokeWidth="1"
                              strokeDasharray="4 3"
                              opacity="0.85"
                            />
                            {/* Corner bracket crosshairs */}
                            <path
                              d={`M ${cardX - 9} ${cardY} L ${cardX - 9} ${cardY - 9} L ${cardX} ${cardY - 9}`}
                              stroke={isTripped ? '#EF4444' : nodeColor}
                              strokeWidth="1.5"
                              fill="none"
                            />
                            <path
                              d={`M ${cardX + cardW + 9} ${cardY} L ${cardX + cardW + 9} ${cardY - 9} L ${cardX + cardW} ${cardY - 9}`}
                              stroke={isTripped ? '#EF4444' : nodeColor}
                              strokeWidth="1.5"
                              fill="none"
                            />
                            <path
                              d={`M ${cardX - 9} ${cardY + cardH} L ${cardX - 9} ${cardY + cardH + 9} L ${cardX} ${cardY + cardH + 9}`}
                              stroke={isTripped ? '#EF4444' : nodeColor}
                              strokeWidth="1.5"
                              fill="none"
                            />
                            <path
                              d={`M ${cardX + cardW + 9} ${cardY + cardH} L ${cardX + cardW + 9} ${cardY + cardH + 9} L ${cardX + cardW} ${cardY + cardH + 9}`}
                              stroke={isTripped ? '#EF4444' : nodeColor}
                              strokeWidth="1.5"
                              fill="none"
                            />
                          </>
                        )}

                        {/* Node Card Chassis */}
                        <rect
                          x={cardX}
                          y={cardY}
                          width={cardW}
                          height={cardH}
                          rx="4"
                          fill={isTripped ? '#2B0E14' : isSelected ? '#0A1E33' : '#081728'}
                          stroke={isTripped ? '#EF4444' : isSelected ? nodeColor : '#1E3752'}
                          strokeWidth={isSelected ? 2 : 1}
                          className="transition-all duration-300"
                        />

                        {/* Top Component Type Bar */}
                        <g transform={`translate(${cardX + 8}, ${cardY + 8})`}>
                          <NodeGlyph type={n.type} color={isTripped ? '#EF4444' : nodeColor} />
                          <text
                            x="18"
                            y="11"
                            fill={isTripped ? '#EF4444' : '#A67C3D'}
                            fontSize="8"
                            fontFamily="monospace"
                            fontWeight="bold"
                            letterSpacing="0.05em"
                          >
                            {n.num} // {n.type.toUpperCase()}
                          </text>
                        </g>

                        {/* Node Main Title */}
                        <text
                          x={cardX + 8}
                          y={cardY + 31}
                          fill={isTripped ? '#FCA5A5' : isSelected ? '#FFFFFF' : '#C9D6E3'}
                          fontSize="9"
                          fontFamily="sans-serif"
                          fontWeight={isSelected ? 'bold' : '600'}
                        >
                          {n.title.length > 17 ? `${n.title.slice(0, 16)}…` : n.title}
                        </text>

                        {/* Bottom Metric Pill inside Card */}
                        <g transform={`translate(${cardX + 8}, ${cardY + 36})`}>
                          <rect
                            x="0"
                            y="1"
                            width="52"
                            height="10"
                            rx="1.5"
                            fill="#06111C"
                            stroke="#1E3752"
                            strokeWidth="0.5"
                          />
                          <text
                            x="4"
                            y="8.5"
                            fill={isTripped ? '#EF4444' : '#4CB8C4'}
                            fontSize="6.5"
                            fontFamily="monospace"
                            fontWeight="bold"
                          >
                            {isTripped ? '⚠️ TRIP' : `⚡ ${n.latency}`}
                          </text>

                          <text
                            x="60"
                            y="8.5"
                            fill="#8FA4B8"
                            fontSize="6.5"
                            fontFamily="monospace"
                          >
                            {n.throughput}
                          </text>
                        </g>
                      </g>
                    )
                  })}
                </svg>
              </div>

              {/* Viewport Bottom Live Inspector Drawer */}
              <div className="relative z-10 border-t border-chalk-line/15 pt-3.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs font-mono">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <span className="text-chalk-line/40 block text-[9px] uppercase">Active Node</span>
                    <strong className="text-chalk-line font-bold">{activeNode.title}</strong>
                  </div>
                  <span className="hidden sm:inline-block h-6 w-px bg-chalk-line/15" />
                  <div>
                    <span className="text-chalk-line/40 block text-[9px] uppercase">Latency</span>
                    <span className="text-signal-cyan font-bold">{activeNode.latency}</span>
                  </div>
                  <span className="hidden sm:inline-block h-6 w-px bg-chalk-line/15" />
                  <div>
                    <span className="text-chalk-line/40 block text-[9px] uppercase">Throughput</span>
                    <span className="text-brass font-bold">{activeNode.throughput}</span>
                  </div>
                  <span className="hidden sm:inline-block h-6 w-px bg-chalk-line/15" />
                  <div>
                    <span className="text-chalk-line/40 block text-[9px] uppercase">Memory</span>
                    <span className="text-olive-success font-bold">{activeNode.memory}</span>
                  </div>
                </div>

                <div className="w-full md:w-auto bg-blueprint-ink/90 border border-chalk-line/15 px-3 py-1.5 rounded-sm max-w-sm truncate text-chalk-line/60 text-[10px]">
                  <span className="text-brass font-bold mr-1.5">AST:</span>
                  <span className="font-mono text-chalk-line/75">{activeNode.specSnippet}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default SceneBuilderPreview
