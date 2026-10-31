/**
 * SceneBuilderPreview.tsx — Interactive CAD Architecture Studio Preview
 * ─────────────────────────────────────────────────────────────────────
 * High-impact, living 3D/CAD studio viewport preview for landing page:
 * - Multi-tiered interactive topologies (Linear Pipeline, Hub-Spoke, Warehouse Grid, Branching DAG)
 * - Protocol-colored conduits (#4CB8C4 HTTPS, #A67C3D gRPC, #6E8B5C SQL, #D97706 AMQP/Kafka)
 * - Animated data packet streams with frame-independent timing
 * - Live Node Inspector (coordinates, memory, p99 SLA, AST schema)
 * - Interactive Chaos & Surge injection toggle (simulates traffic spike & circuit breaking)
 */

import React, { useState, useMemo } from 'react'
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
  x: number
  y: number
  protocol: 'HTTPS' | 'gRPC' | 'SQL' | 'AMQP'
  latency: string
  p99: string
  status: 'optimal' | 'warning' | 'alert'
  connections: string[] // Target node IDs
  memory: string
  specSnippet: string
}

const TOPOLOGY_DATA: Record<string, StudioNode[]> = {
  linear_pipeline: [
    {
      id: 'node-gw',
      num: '01',
      title: 'Cloudflare Ingress Gateway',
      sublabel: 'TLS 1.3 & Edge Rate Limiter',
      type: 'Gateway',
      x: 70,
      y: 110,
      protocol: 'HTTPS',
      latency: '4ms',
      p99: '8ms',
      status: 'optimal',
      connections: ['node-sec'],
      memory: '128 MB',
      specSnippet: 'envoy.ingress.v3: TLS_AES_256_GCM_SHA384, rate_limit: 5000 rps',
    },
    {
      id: 'node-sec',
      num: '02',
      title: 'JWT & Rate Limit Sentry',
      sublabel: 'OIDC Asymmetric Verification',
      type: 'Security',
      x: 180,
      y: 70,
      protocol: 'gRPC',
      latency: '2ms',
      p99: '5ms',
      status: 'optimal',
      connections: ['node-queue', 'node-cache'],
      memory: '256 MB',
      specSnippet: 'auth.sentry.jwt: RS256, jwks_cache_ttl: 300s, claims: [sub, exp, iss]',
    },
    {
      id: 'node-cache',
      num: '03',
      title: 'Redis Cluster Session Lock',
      sublabel: 'Distributed Redlock Mutex',
      type: 'Cache',
      x: 270,
      y: 165,
      protocol: 'HTTPS',
      latency: '1ms',
      p99: '3ms',
      status: 'optimal',
      connections: ['node-worker'],
      memory: '1.2 GB',
      specSnippet: 'redis.cluster: 3-master 3-replica, evict: allkeys-lru, maxmemory: 2gb',
    },
    {
      id: 'node-queue',
      num: '04',
      title: 'Kafka Partitioned Stream',
      sublabel: 'Persistent Order Events Log',
      type: 'Queue',
      x: 320,
      y: 70,
      protocol: 'AMQP',
      latency: '8ms',
      p99: '14ms',
      status: 'optimal',
      connections: ['node-worker'],
      memory: '4.8 GB',
      specSnippet: 'kafka.topic.orders: partitions=12, replication=3, retention=7d, ack=all',
    },
    {
      id: 'node-worker',
      num: '05',
      title: 'Order Orchestration Svc',
      sublabel: 'Stateless Go Worker Cluster',
      type: 'Service',
      x: 430,
      y: 110,
      protocol: 'gRPC',
      latency: '12ms',
      p99: '24ms',
      status: 'optimal',
      connections: ['node-db'],
      memory: '512 MB',
      specSnippet: 'service.orders.go: concurrency=64, pool_max=200, circuit_breaker: enabled',
    },
    {
      id: 'node-db',
      num: '06',
      title: 'PostgreSQL ACID Primary',
      sublabel: 'Multi-AZ WAL Replication',
      type: 'Database',
      x: 540,
      y: 110,
      protocol: 'SQL',
      latency: '28ms',
      p99: '45ms',
      status: 'optimal',
      connections: [],
      memory: '8.0 GB',
      specSnippet: 'postgres.primary: wal_level=logical, max_connections=400, sync_replica=2',
    },
  ],
  hub_spoke: [
    {
      id: 'node-hub',
      num: '01',
      title: 'Kafka Central Event Hub',
      sublabel: 'Unified Event Bus Mesh',
      type: 'Queue',
      x: 310,
      y: 110,
      protocol: 'AMQP',
      latency: '6ms',
      p99: '12ms',
      status: 'optimal',
      connections: ['node-gw', 'node-auth', 'node-order', 'node-telemetry', 'node-olap'],
      memory: '8.0 GB',
      specSnippet: 'event.hub.kafka: high-throughput stream bus, zstd compression',
    },
    {
      id: 'node-gw',
      num: '02',
      title: 'Edge Ingress Gateway',
      sublabel: 'Global CDN TLS Termination',
      type: 'Gateway',
      x: 120,
      y: 50,
      protocol: 'HTTPS',
      latency: '3ms',
      p99: '7ms',
      status: 'optimal',
      connections: ['node-hub'],
      memory: '256 MB',
      specSnippet: 'ingress.proxy: HTTP/2 & HTTP/3 edge terminating reverse proxy',
    },
    {
      id: 'node-auth',
      num: '03',
      title: 'Keycloak SSO Sentry',
      sublabel: 'Zero-Trust Token Authority',
      type: 'Security',
      x: 120,
      y: 170,
      protocol: 'gRPC',
      latency: '4ms',
      p99: '9ms',
      status: 'optimal',
      connections: ['node-hub'],
      memory: '512 MB',
      specSnippet: 'iam.keycloak: RS256 token validation with redis session revocation',
    },
    {
      id: 'node-order',
      num: '04',
      title: 'Transactional Fulfillment',
      sublabel: 'Order Lifecycle State Machine',
      type: 'Service',
      x: 500,
      y: 50,
      protocol: 'gRPC',
      latency: '14ms',
      p99: '26ms',
      status: 'optimal',
      connections: ['node-hub'],
      memory: '1.0 GB',
      specSnippet: 'orders.fulfillment: temporal state machine orchestration',
    },
    {
      id: 'node-telemetry',
      num: '05',
      title: 'ClickHouse Analytics',
      sublabel: 'Real-Time Columnar Ingest',
      type: 'Database',
      x: 500,
      y: 170,
      protocol: 'SQL',
      latency: '22ms',
      p99: '38ms',
      status: 'optimal',
      connections: ['node-hub'],
      memory: '16 GB',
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
      x: 140,
      y: 65,
      protocol: 'SQL',
      latency: '2ms',
      p99: '5ms',
      status: 'optimal',
      connections: ['node-us-west', 'node-eu-central'],
      memory: '16 GB',
      specSnippet: 'raft.consensus.us-east: leader epoch=14, term=8, heartbeat=50ms',
    },
    {
      id: 'node-us-west',
      num: '02',
      title: 'US-West Active Follower',
      sublabel: 'Async Quorum Replicant',
      type: 'Database',
      x: 140,
      y: 160,
      protocol: 'SQL',
      latency: '24ms',
      p99: '35ms',
      status: 'optimal',
      connections: ['node-eu-central', 'node-ap-south'],
      memory: '16 GB',
      specSnippet: 'raft.replica.us-west: log_lag=0, commit_index=841920',
    },
    {
      id: 'node-eu-central',
      num: '03',
      title: 'EU-Central Active Follower',
      sublabel: 'GDPR Local Shard Master',
      type: 'Database',
      x: 460,
      y: 65,
      protocol: 'SQL',
      latency: '45ms',
      p99: '70ms',
      status: 'optimal',
      connections: ['node-ap-south'],
      memory: '16 GB',
      specSnippet: 'raft.replica.eu-central: eu_region_residency=strict, commit_index=841920',
    },
    {
      id: 'node-ap-south',
      num: '04',
      title: 'AP-South Read Replica',
      sublabel: 'Low-Latency Regional Mirror',
      type: 'Database',
      x: 460,
      y: 160,
      protocol: 'SQL',
      latency: '60ms',
      p99: '85ms',
      status: 'optimal',
      connections: [],
      memory: '12 GB',
      specSnippet: 'postgres.read_replica: streaming_replication_delay < 100ms',
    },
  ],
  branching: [
    {
      id: 'node-gw',
      num: '01',
      title: 'Envoy Adaptive Ingress',
      sublabel: 'Weighted Canary Routing',
      type: 'Gateway',
      x: 80,
      y: 110,
      protocol: 'HTTPS',
      latency: '3ms',
      p99: '6ms',
      status: 'optimal',
      connections: ['node-primary', 'node-canary'],
      memory: '256 MB',
      specSnippet: 'envoy.canary: primary=90%, experimental_canary=10%, outlier_detect=on',
    },
    {
      id: 'node-primary',
      num: '02',
      title: 'Payment Engine (Stable v2)',
      sublabel: 'High-Throughput Stripe Svc',
      type: 'Service',
      x: 280,
      y: 60,
      protocol: 'gRPC',
      latency: '15ms',
      p99: '28ms',
      status: 'optimal',
      connections: ['node-settle'],
      memory: '512 MB',
      specSnippet: 'payment.stable.v2: pci_dss_compliant, token_vault: hashicorp',
    },
    {
      id: 'node-canary',
      num: '03',
      title: 'Payment Engine (Canary v3)',
      sublabel: 'Zero-Copy Protobuf Stream',
      type: 'Service',
      x: 280,
      y: 160,
      protocol: 'gRPC',
      latency: '8ms',
      p99: '16ms',
      status: 'optimal',
      connections: ['node-settle', 'node-dlq'],
      memory: '384 MB',
      specSnippet: 'payment.canary.v3: rust_transport, zero_alloc_deserialization',
    },
    {
      id: 'node-settle',
      num: '04',
      title: 'Multi-Bank Settlement Ledger',
      sublabel: 'ACID Persistent Bookkeeper',
      type: 'Database',
      x: 490,
      y: 60,
      protocol: 'SQL',
      latency: '32ms',
      p99: '52ms',
      status: 'optimal',
      connections: [],
      memory: '12 GB',
      specSnippet: 'ledger.acid: strict_serializable, two_phase_commit_engine',
    },
    {
      id: 'node-dlq',
      num: '05',
      title: 'Dead-Letter Queue (DLQ)',
      sublabel: 'Circuit Breaker Fallback',
      type: 'Queue',
      x: 490,
      y: 160,
      protocol: 'AMQP',
      latency: '5ms',
      p99: '10ms',
      status: 'warning',
      connections: [],
      memory: '2.0 GB',
      specSnippet: 'queue.dlq: auto_retry_backoff=exponential, max_attempts=5',
    },
  ],
}

export const SceneBuilderPreview: React.FC<SceneBuilderPreviewProps> = ({
  className = '',
}) => {
  const [selectedTopology, setSelectedTopology] = useState<keyof typeof TOPOLOGY_DATA>('linear_pipeline')
  const [activeNodeId, setActiveNodeId] = useState<string>('node-queue')
  const [isSimulating, setIsSimulating] = useState(true)
  const [trafficLoad, setTrafficLoad] = useState<'normal' | 'surge'>('normal')
  const reducedMotion = useReducedMotion()

  const currentNodes = TOPOLOGY_DATA[selectedTopology] || TOPOLOGY_DATA.linear_pipeline
  const activeNode = currentNodes.find((n) => n.id === activeNodeId) || currentNodes[0]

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

  // Protocol colors matching blueprint specification
  const getProtocolColor = (proto: string) => {
    switch (proto) {
      case 'HTTPS': return '#4CB8C4'
      case 'gRPC':  return '#A67C3D'
      case 'SQL':   return '#6E8B5C'
      case 'AMQP':  return '#D97706'
      default:      return '#C9D6E3'
    }
  }

  return (
    <section
      id="scene-builder-preview"
      aria-label="Scene Builder CAD Studio Preview"
      className={`relative z-20 py-24 md:py-32 px-6 md:px-12 bg-blueprint-ink border-t border-chalk-line/15 text-blueprint-paper ${className}`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="mb-10">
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
              <p className="font-body text-sm text-chalk-line/60 max-w-xl mt-3 leading-relaxed">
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
          className="rounded border border-chalk-line/25 bg-[#071320] shadow-[0_20px_50px_rgba(0,0,0,0.6)] overflow-hidden"
          data-testid="scene-builder-preview"
        >
          {/* Top Workbench App Bar */}
          <div className="border-b border-chalk-line/15 bg-blueprint-ink/95 px-5 py-3 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="relative flex h-2.5 w-2.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${trafficLoad === 'surge' ? 'bg-amber-400' : 'bg-signal-cyan'}`} />
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${trafficLoad === 'surge' ? 'bg-amber-500' : 'bg-signal-cyan'}`} />
              </span>
              <span className="font-bold text-chalk-line uppercase tracking-wider">
                SCHEMATIC CAD STUDIO // LIVE STAGE VIEW
              </span>
              <span className="hidden sm:inline-block text-chalk-line/30">|</span>
              <span className="hidden sm:inline-block text-brass font-semibold">
                TOPOLOGY: {selectedTopology.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Traffic Load Switcher */}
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

              {/* Simulation Toggle */}
              <button
                type="button"
                onClick={() => setIsSimulating((s) => !s)}
                className={`px-2.5 py-1 rounded-sm border text-[10px] uppercase font-bold tracking-wider transition-all ${
                  isSimulating
                    ? 'border-signal-cyan bg-signal-cyan/15 text-signal-cyan'
                    : 'border-chalk-line/20 text-chalk-line/40'
                }`}
              >
                {isSimulating ? 'SIMULATION: ON' : 'SIMULATION: PAUSED'}
              </button>

              <span className="hidden md:inline-flex text-[10px] text-olive-success font-semibold px-2.5 py-1 rounded-sm border border-olive-success/30 bg-olive-success/10">
                HEALTH: 98/100
              </span>
            </div>
          </div>

          {/* Main CAD Studio Layout: Left Stages List + Center 3D/CAD Viewport */}
          <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] min-h-[460px]">
            {/* Left Outliner Sidebar */}
            <div className="border-r border-chalk-line/15 bg-blueprint-ink/70 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-chalk-line/15 text-[10px] font-mono uppercase tracking-wider text-chalk-line/40 font-bold">
                  <span>STAGE SEQUENCE</span>
                  <span>LATENCY</span>
                </div>

                <div className="space-y-1.5">
                  {currentNodes.map((n) => {
                    const isActive = n.id === activeNode.id
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => setActiveNodeId(n.id)}
                        className={`w-full text-left p-2.5 rounded border transition-all text-xs font-mono group ${
                          isActive
                            ? 'border-signal-cyan bg-signal-cyan/15 text-signal-cyan font-bold shadow-[0_0_15px_rgba(76,184,196,0.15)]'
                            : 'border-chalk-line/10 bg-blueprint-ink/40 text-chalk-line/70 hover:border-chalk-line/30 hover:bg-blueprint-ink/70'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] uppercase tracking-wider text-brass font-semibold">
                            {n.num} // {n.type}
                          </span>
                          <span className={`text-[10px] font-bold ${isActive ? 'text-signal-cyan' : 'text-chalk-line/50'}`}>
                            {n.latency}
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
                  Select Topology Mesh:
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

            {/* Center: Interactive CAD Viewport Canvas */}
            <div className="relative bg-[#050C16] p-6 flex flex-col justify-between overflow-hidden select-none">
              {/* Technical Blueprint Coordinate Grid */}
              <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none" aria-hidden="true">
                <defs>
                  <pattern id="cad-grid-lg" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#4CB8C4" strokeWidth="0.5" />
                    <circle cx="0" cy="0" r="1.5" fill="#4CB8C4" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#cad-grid-lg)" />
              </svg>

              {/* Viewport Top Coordinate Readout */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-[10px] font-mono text-chalk-line/50">
                <div className="flex items-center gap-3">
                  <span className="text-signal-cyan font-bold">POV: PERSPECTIVE [60° FOV]</span>
                  <span>·</span>
                  <span>XYZ: [{activeNode.x * 2}, {activeNode.y}, -120]</span>
                  <span>·</span>
                  <span className="text-brass">P99: {activeNode.p99}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-chalk-line/30">CONDUIT PROTOCOL:</span>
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

              {/* Dynamic 2D/3D Vector Topology Canvas */}
              <div className="relative z-10 my-4 flex items-center justify-center min-h-[260px]">
                <svg
                  viewBox="0 0 620 220"
                  className="w-full max-w-2xl h-auto drop-shadow-[0_0_30px_rgba(76,184,196,0.15)]"
                  fill="none"
                  role="img"
                  aria-label="3D CAD Topology Diagram"
                >
                  {/* Subtle depth gradient glow behind the active node */}
                  <radialGradient id="node-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={getProtocolColor(activeNode.protocol)} stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#050C16" stopOpacity="0" />
                  </radialGradient>
                  <circle cx={activeNode.x} cy={activeNode.y} r="55" fill="url(#node-glow)" />

                  {/* Conduits (Lines between connected nodes) */}
                  {conduits.map((c, i) => {
                    const isConnectedToActive = c.from.id === activeNode.id || c.to.id === activeNode.id
                    const strokeColor = isConnectedToActive ? getProtocolColor(c.protocol) : '#1E354C'
                    const strokeWidth = isConnectedToActive ? 2.5 : 1.2
                    const strokeDash = isConnectedToActive ? 'none' : '4 4'

                    return (
                      <g key={`conduit-${i}`}>
                        <line
                          x1={c.from.x}
                          y1={c.from.y}
                          x2={c.to.x}
                          y2={c.to.y}
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          strokeDasharray={strokeDash}
                          strokeLinecap="round"
                          opacity={isConnectedToActive ? 0.95 : 0.4}
                        />

                        {/* Midpoint Protocol Badge */}
                        {isConnectedToActive && (
                          <g transform={`translate(${(c.from.x + c.to.x) / 2}, ${(c.from.y + c.to.y) / 2})`}>
                            <rect
                              x="-18"
                              y="-7"
                              width="36"
                              height="14"
                              rx="2"
                              fill="#071320"
                              stroke={getProtocolColor(c.protocol)}
                              strokeWidth="0.8"
                            />
                            <text
                              x="0"
                              y="3"
                              textAnchor="middle"
                              fill={getProtocolColor(c.protocol)}
                              fontSize="7"
                              fontFamily="monospace"
                              fontWeight="bold"
                            >
                              {c.protocol}
                            </text>
                          </g>
                        )}
                      </g>
                    )
                  })}

                  {/* Flow Data Packets along Conduits */}
                  {isSimulating && !reducedMotion && conduits.map((c, i) => {
                    const isConnected = c.from.id === activeNode.id || c.to.id === activeNode.id
                    const dur = trafficLoad === 'surge' ? '1.0s' : '2.2s'
                    const color = getProtocolColor(c.protocol)

                    return (
                      <g key={`packet-${i}`}>
                        <circle r={isConnected ? 3.5 : 2} fill={color} opacity={isConnected ? 1.0 : 0.6}>
                          <animateMotion
                            path={`M ${c.from.x} ${c.from.y} L ${c.to.x} ${c.to.y}`}
                            dur={dur}
                            repeatCount="indefinite"
                            begin={`${(i * 0.35) % 2}s`}
                          />
                        </circle>
                      </g>
                    )
                  })}

                  {/* Nodes */}
                  {currentNodes.map((n) => {
                    const isSelected = n.id === activeNode.id
                    const nodeColor = getProtocolColor(n.protocol)

                    return (
                      <g
                        key={n.id}
                        onClick={() => setActiveNodeId(n.id)}
                        className="cursor-pointer transition-transform duration-200"
                      >
                        {/* Selected Reticle Target Ring */}
                        {isSelected && (
                          <>
                            <circle
                              cx={n.x}
                              cy={n.y}
                              r={26}
                              fill="none"
                              stroke={nodeColor}
                              strokeWidth="1"
                              strokeDasharray="4 3"
                              opacity="0.8"
                            >
                              {!reducedMotion && (
                                <animateTransform
                                  attributeName="transform"
                                  type="rotate"
                                  from={`0 ${n.x} ${n.y}`}
                                  to={`360 ${n.x} ${n.y}`}
                                  dur="8s"
                                  repeatCount="indefinite"
                                />
                              )}
                            </circle>
                            <circle
                              cx={n.x}
                              cy={n.y}
                              r={22}
                              fill="none"
                              stroke={nodeColor}
                              strokeWidth="0.8"
                              opacity="0.4"
                            />
                          </>
                        )}

                        {/* Outer Solid Chassis */}
                        <circle
                          cx={n.x}
                          cy={n.y}
                          r={isSelected ? 16 : 13}
                          fill="#091A2B"
                          stroke={isSelected ? nodeColor : '#2A435E'}
                          strokeWidth={isSelected ? 2.5 : 1.5}
                          className="transition-all duration-300"
                        />

                        {/* Inner Luminous Core */}
                        <circle
                          cx={n.x}
                          cy={n.y}
                          r={isSelected ? 6 : 4}
                          fill={isSelected ? nodeColor : '#4CB8C4'}
                          opacity={isSelected ? 1.0 : 0.7}
                        />

                        {/* Node Label Text */}
                        <text
                          x={n.x}
                          y={n.y + (n.y > 110 ? -22 : 28)}
                          textAnchor="middle"
                          fill={isSelected ? '#F4F2EC' : '#8FA4B8'}
                          fontSize={isSelected ? '9.5' : '8.5'}
                          fontFamily="monospace"
                          fontWeight={isSelected ? 'bold' : 'normal'}
                          className="transition-colors duration-200"
                        >
                          {n.num} {n.type.toUpperCase()}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              </div>

              {/* Viewport Bottom Live Inspector Drawer */}
              <div className="relative z-10 border-t border-chalk-line/15 pt-3.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs font-mono">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <span className="text-chalk-line/40 block text-[9px] uppercase">Active Stage Node</span>
                    <strong className="text-chalk-line font-bold">{activeNode.title}</strong>
                  </div>
                  <span className="hidden sm:inline-block h-6 w-px bg-chalk-line/15" />
                  <div>
                    <span className="text-chalk-line/40 block text-[9px] uppercase">Latency</span>
                    <span className="text-signal-cyan font-bold">{activeNode.latency}</span>
                  </div>
                  <span className="hidden sm:inline-block h-6 w-px bg-chalk-line/15" />
                  <div>
                    <span className="text-chalk-line/40 block text-[9px] uppercase">Memory Footprint</span>
                    <span className="text-brass font-bold">{activeNode.memory}</span>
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
