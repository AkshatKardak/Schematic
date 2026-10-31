import type { TemplateType } from './types'

export interface BuilderStage {
  id?: string
  title: string
  description: string
  color: string
  presenter_notes?: string
  narration_asset_id?: string | null
}

export interface InferredConnection {
  from: number | string
  to: number | string
  label?: string
  protocol?: string
  latencyMs?: number
}

/**
 * Generates an architectural starter scene derived from project name & description
 * ensuring the 3D canvas is never blank upon scene creation or empty opening.
 */
export function generateStarterStages(
  projectName?: string,
  projectDescription?: string
): BuilderStage[] {
  const name = (projectName || 'Architecture').trim()
  const desc = (projectDescription || '').toLowerCase()

  // 1. Event-driven / Streaming domain
  if (
    desc.includes('event') ||
    desc.includes('stream') ||
    desc.includes('kafka') ||
    desc.includes('telemetry') ||
    desc.includes('queue') ||
    desc.includes('mqtt')
  ) {
    return [
      {
        title: `${name} Ingestion Edge`,
        description: 'Real-time telemetry and streaming event ingestion with backpressure control and TLS termination.',
        color: '#4CB8C4',
        presenter_notes: 'Ingests high-frequency event bursts with non-blocking backpressure.',
      },
      {
        title: 'Partitioned Event Broker',
        description: 'Distributed event log (Kafka/Pulsar) decoupling producers and downstream consumer groups.',
        color: '#C99A52',
        presenter_notes: 'Durable replicated partitions with automated consumer offset tracking.',
      },
      {
        title: 'Stream Processing Swarm',
        description: 'Auto-scaling stateless consumer workers executing transformations and business logic.',
        color: '#4CB8C4',
        presenter_notes: 'Horizontal container scaling maintaining < 50ms end-to-end processing SLA.',
      },
      {
        title: 'Time-Series & Analytics Sink',
        description: 'Persistent columnar storage and analytical database with multi-AZ failover.',
        color: '#6E8B5C',
        presenter_notes: 'Multi-AZ replication with automated point-in-time recovery snapshots.',
      },
    ]
  }

  // 2. Auth / API / Security domain
  if (
    desc.includes('auth') ||
    desc.includes('oauth') ||
    desc.includes('security') ||
    desc.includes('token') ||
    desc.includes('gateway')
  ) {
    return [
      {
        title: 'WAF & Ingress Controller',
        description: 'Global CDN edge layer handling DDoS mitigation and SSL/TLS termination.',
        color: '#4CB8C4',
        presenter_notes: 'Cloudflare/WAF traffic inspection and SSL/TLS boundary termination.',
      },
      {
        title: 'API Gateway & Auth Service',
        description: 'Centralized RS256 JWT validation, OAuth2 token exchange, and dynamic route dispatch.',
        color: '#C99A52',
        presenter_notes: 'Stateless token verification with sub-millisecond public key caching.',
      },
      {
        title: `${name} Domain Services`,
        description: 'Containerized microservices cluster running core domain workflows and business logic.',
        color: '#4CB8C4',
        presenter_notes: 'Zero-trust mTLS mesh communication between internal services.',
      },
      {
        title: 'Session Cache & Vault Store',
        description: 'Encrypted Redis session store backed by multi-AZ relational database.',
        color: '#6E8B5C',
        presenter_notes: 'Hardware security module (HSM) key rotation and encrypted storage volumes.',
      },
    ]
  }

  // 3. High-Frequency / Finance / Transaction domain
  if (
    desc.includes('order') ||
    desc.includes('payment') ||
    desc.includes('trade') ||
    desc.includes('finance') ||
    desc.includes('checkout')
  ) {
    return [
      {
        title: 'Payment Gateway & Ingress',
        description: 'PCI-DSS compliant ingress gateway terminating client transactions and tokenizing payloads.',
        color: '#4CB8C4',
        presenter_notes: 'PCI-DSS level 1 certified edge with cryptographic card tokenization.',
      },
      {
        title: 'Transaction Validation Worker',
        description: 'Fraud detection and double-spend verification engine validating transaction constraints.',
        color: '#C99A52',
        presenter_notes: 'Real-time rule evaluation and heuristic fraud screening in under 15ms.',
      },
      {
        title: 'Distributed Ledger Engine',
        description: 'High-throughput ACID transaction processing cluster with two-phase commit.',
        color: '#4CB8C4',
        presenter_notes: 'Strict serializable isolation and idempotent mutation deduplication.',
      },
      {
        title: 'Audited Financial Ledger Store',
        description: 'Immutable append-only state store and synchronous read-replica pool.',
        color: '#6E8B5C',
        presenter_notes: 'Cryptographically signed audit log with synchronous multi-region replication.',
      },
    ]
  }

  // 4. Default Universal Production Architecture
  return [
    {
      title: `${name} Ingestion Gateway`,
      description: 'High-throughput reverse proxy handling TLS termination, rate-limiting, and routing.',
      color: '#4CB8C4',
      presenter_notes: 'P99 latency < 15ms with automatic rate limiting and DDoS protection.',
    },
    {
      title: `${name} Compute Cluster`,
      description: 'Stateless containerized service executing domain business logic and workflow pipelines.',
      color: '#C99A52',
      presenter_notes: 'Horizontal Pod Autoscaler dynamically maintaining target CPU/memory utilization.',
    },
    {
      title: 'High-Availability State Store',
      description: 'Multi-AZ persistent database with automated failover and read-replica distribution.',
      color: '#6E8B5C',
      presenter_notes: 'ACID compliance with synchronous replication across 3 failure domains.',
    },
  ]
}

/**
 * Infer technical description based on stage title and pipeline stage index.
 */
export function inferTechnicalDescription(title: string, index: number, total: number): string {
  const t = title.toLowerCase()

  if (t.includes('ingress') || t.includes('gateway') || t.includes('edge') || t.includes('proxy') || t.includes('waf')) {
    return 'High-throughput ingress reverse proxy handling TLS termination, rate-limiting, and request routing with P99 < 15ms.'
  }
  if (t.includes('auth') || t.includes('oauth') || t.includes('jwt') || t.includes('identity')) {
    return 'Stateless authentication and authorization layer verifying digital signatures, tokens, and role permissions.'
  }
  if (t.includes('queue') || t.includes('kafka') || t.includes('stream') || t.includes('broker') || t.includes('event')) {
    return 'Partitioned distributed event log ensuring durable at-least-once message delivery and backpressure buffering.'
  }
  if (t.includes('cache') || t.includes('redis') || t.includes('memcached')) {
    return 'Low-latency in-memory cache layer providing sub-millisecond lookups and mitigating read spikes on persistence tiers.'
  }
  if (t.includes('db') || t.includes('database') || t.includes('storage') || t.includes('postgres') || t.includes('aurora') || t.includes('sql')) {
    return 'ACID-compliant primary database with multi-AZ synchronous replication, automated failover, and point-in-time recovery.'
  }
  if (t.includes('worker') || t.includes('compute') || t.includes('service') || t.includes('process') || t.includes('swarm')) {
    return 'Stateless containerized domain service executing business logic with horizontal pod auto-scaling and health probes.'
  }
  if (t.includes('replica') || t.includes('standby')) {
    return 'Automated standby replica providing active-passive failover and automated health-check synchronization.'
  }

  return `Production-grade architecture stage ${index + 1} of ${total} with isolated fault domain, telemetry monitoring, and auto-recovery failover.`
}

/**
 * Infer presenter notes for architectural walkthrough.
 */
export function inferPresenterNotes(title: string): string {
  const t = title.toLowerCase()
  if (t.includes('gateway') || t.includes('ingress')) {
    return 'Highlight edge SSL/TLS offloading, client connection pooling, and DDoS rate-limiting ceilings.'
  }
  if (t.includes('cache')) {
    return 'Detail cache eviction policy (LRU), TTL sizing, and projected 95% cache hit ratio.'
  }
  if (t.includes('queue') || t.includes('event')) {
    return 'Discuss consumer group scaling, partition partitioning key strategy, and dead-letter queue retries.'
  }
  if (t.includes('db') || t.includes('store')) {
    return 'Emphasize synchronous multi-AZ replica consistency, automated daily snapshots, and RPO/RTO metrics.'
  }
  return 'Review deployment topology, throughput capacity, and zero-downtime rolling update mechanics.'
}

/**
 * Automatically infers suitable topology template from text keywords.
 */
export function inferTopologyTemplate(text: string): TemplateType {
  const t = text.toLowerCase()
  if (t.includes('cqrs') || t.includes('event sourcing') || t.includes('read-write')) {
    return 'cqrs_event_sourcing'
  }
  if (t.includes('dag') || t.includes('microservice') || t.includes('services')) {
    return 'microservices_dag'
  }
  if (t.includes('hub') || t.includes('spoke') || t.includes('central')) {
    return 'hub_spoke'
  }
  if (t.includes('grid') || t.includes('warehouse') || t.includes('matrix')) {
    return 'warehouse_grid'
  }
  if (t.includes('edge') || t.includes('serverless') || t.includes('lambda') || t.includes('worker')) {
    return 'serverless_edge'
  }
  if (t.includes('branch') || t.includes('decision') || t.includes('conditional')) {
    return 'branching'
  }
  if (t.includes('event') || t.includes('stream') || t.includes('kafka') || t.includes('mqtt') || t.includes('mesh')) {
    return 'event_driven_mesh'
  }
  return 'linear_pipeline'
}

/**
 * Parses spec text (OpenAPI / Swagger, Docker Compose, Mermaid, SQL DDL) or URL into stages.
 */
export function parseSpecToStages(specContent: string): { stages: BuilderStage[]; template: TemplateType } {
  const content = specContent.trim()
  const stages: BuilderStage[] = []

  // 1. Mermaid diagram (graph TD, graph LR, etc.)
  if (content.includes('graph ') || content.includes('flowchart ')) {
    const nodeMatches = content.matchAll(/([A-Za-z0-9_-]+)\[([^\]]+)\]/g)
    const seen = new Set<string>()
    for (const match of nodeMatches) {
      const label = match[2].trim()
      if (!seen.has(label)) {
        seen.add(label)
        stages.push({
          title: label,
          description: inferTechnicalDescription(label, stages.length, 5),
          color: stages.length === 0 ? '#4CB8C4' : '#C99A52',
          presenter_notes: inferPresenterNotes(label),
        })
      }
    }
    if (stages.length > 0) {
      return { stages, template: 'microservices_dag' }
    }
  }

  // 2. Docker Compose
  if (content.includes('services:') || content.includes('version:')) {
    const serviceMatches = content.matchAll(/^ {2}([a-zA-Z0-9_-]+):/gm)
    for (const match of serviceMatches) {
      const sName = match[1].trim()
      stages.push({
        title: `${sName.charAt(0).toUpperCase() + sName.slice(1)} Service`,
        description: inferTechnicalDescription(sName, stages.length, 5),
        color: '#4CB8C4',
        presenter_notes: inferPresenterNotes(sName),
      })
    }
    if (stages.length > 0) {
      return { stages, template: 'microservices_dag' }
    }
  }

  // 3. OpenAPI / Swagger spec (JSON or YAML)
  if (content.includes('swagger') || content.includes('openapi') || content.includes('paths:')) {
    const pathMatches = content.matchAll(/"?\/([a-zA-Z0-9_-]+)(?:\/[a-zA-Z0-9_{}-]*)*"?:/g)
    const pathRoots = new Set<string>()
    for (const m of pathMatches) {
      const root = m[1].toLowerCase()
      if (root !== 'api' && root !== 'v1' && root !== 'v2') {
        pathRoots.add(root)
      }
    }

    stages.push({
      title: 'OpenAPI Ingress Gateway',
      description: 'Reverse proxy and API router directing client requests to documented endpoints.',
      color: '#4CB8C4',
      presenter_notes: 'Strict schema validation matching OpenAPI specifications.',
    })

    for (const root of Array.from(pathRoots).slice(0, 4)) {
      const formatted = root.charAt(0).toUpperCase() + root.slice(1)
      stages.push({
        title: `${formatted} Resource Service`,
        description: `Handles RESTful operations and business rules for /${root} resources.`,
        color: '#C99A52',
        presenter_notes: `Implements /${root} endpoints with validated request/response contracts.`,
      })
    }

    stages.push({
      title: 'Persistent Storage Tier',
      description: 'Underlying relational and document stores holding persistent entity schemas.',
      color: '#6E8B5C',
      presenter_notes: 'Schema migration and entity relational mappings for OpenAPI resources.',
    })

    return { stages, template: 'hub_spoke' }
  }

  // Fallback
  return {
    stages: generateStarterStages('Parsed Architecture', content),
    template: inferTopologyTemplate(content),
  }
}

/**
 * Applies AI Copilot auto_fix_patch to stages.
 */
export function applyAutoFixPatch(
  currentStages: BuilderStage[],
  patch: any,
  recommendation?: any
): { stages: BuilderStage[]; description: string } {
  if (!patch) return { stages: currentStages, description: 'No patch provided' }

  const next = [...currentStages]

  if (patch.type === 'add_redundancy') {
    const targetTitle = recommendation?.target_node_id || recommendation?.title || 'Core Service'
    const cleanTitle = targetTitle.replace(/^Deploy Redundant Replica for '/i, '').replace(/'$/i, '')
    const replicaStage: BuilderStage = {
      title: `${cleanTitle} (Standby Replica)`,
      description: `Automated multi-AZ failover replica for ${cleanTitle} with real-time health-check synchronization and zero data loss SLA.`,
      color: '#4CB8C4',
      presenter_notes: 'Active-passive failover configuration with automated RTO < 30s.',
    }
    next.push(replicaStage)
    return { stages: next, description: `Added standby replica for ${cleanTitle}` }
  }

  if (patch.type === 'insert_gateway') {
    const gatewayStage: BuilderStage = {
      title: 'API Gateway & Security Boundary',
      description: 'Hardened ingress boundary enforcing mTLS, JWT signature validation, and WAF rate-limiting before internal services.',
      color: '#C99A52',
      presenter_notes: 'Terminates public traffic and isolates private VPC subnet.',
    }
    next.unshift(gatewayStage)
    return { stages: next, description: 'Inserted API Gateway & Security Boundary at ingress' }
  }

  if (patch.type === 'insert_cache') {
    const cacheStage: BuilderStage = {
      title: 'Distributed Redis Cache Layer',
      description: 'In-memory caching cluster absorbing repeat read queries, reducing database fan-in pressure, and delivering < 2ms latency.',
      color: '#6E8B5C',
      presenter_notes: 'Configured with LRU eviction and connection pooling.',
    }
    if (next.length > 1) {
      next.splice(next.length - 1, 0, cacheStage)
    } else {
      next.push(cacheStage)
    }
    return { stages: next, description: 'Inserted Distributed Redis Cache Layer' }
  }

  if (patch.type === 'decouple_async') {
    const brokerStage: BuilderStage = {
      title: 'Async Event Broker (Kafka/RabbitMQ)',
      description: 'Durable event bus decoupling circular synchronous calls via asynchronous pub/sub messaging and dead-letter queues.',
      color: '#4CB8C4',
      presenter_notes: 'Eliminates cascading synchronous failures across service boundaries.',
    }
    next.push(brokerStage)
    return { stages: next, description: 'Inserted Asynchronous Event Broker to decouple dependencies' }
  }

  return { stages: currentStages, description: 'Unknown patch type' }
}
