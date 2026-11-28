"""Domain packs for multi-domain AI scene generation.

Encapsulates vocabulary, rules, few-shot examples, stage colors,
and repair fallbacks for each supported domain.
"""
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class DomainPack:
    key: str
    label_rules: str
    node_types: list[str]
    edge_protocols: list[str]
    stage_types: list[str]
    flow_focus_map: dict[str, str]
    few_shot: str
    generic_fallbacks: dict[str, str]
    stage_palette: dict[str, str]
    blocklist_extra: set[str] = field(default_factory=set)


ENGINEERING = DomainPack(
    key="engineering",
    label_rules="""1. CONCRETE REAL TECHNOLOGIES ONLY:
   - Every node label MUST name a concrete software technology, service role, or infrastructure component (e.g., "PostgreSQL Primary Store", "Apache Kafka Ingestion Topic", "Redis Cluster Cache", "Envoy Ingress Gateway", "Next.js Web Client", "Order Orchestration Service", "Stripe Payment Gateway", "Qdrant Vector DB", "ClickHouse OLAP").
   - NEVER use placeholder, generic, or abstract names. The following are STRICTLY PROHIBITED in node labels:
     ["Service", "Component", "Node", "Database", "Service 1", "Service 2", "Main Pipeline", "API", "Backend", "App", "Server", "Queue", "Cache"].""",
    node_types=["client", "gateway", "service", "database", "queue", "cache", "external"],
    edge_protocols=["HTTPS", "gRPC", "WebSocket", "SQL", "Kafka", "AMQP", "MQTT", "TCP", "S3"],
    stage_types=["client", "gateway", "service", "database", "queue", "cache", "external"],
    flow_focus_map={
        "api_request_flow": "Synchronous request/response and RPC pathways",
        "database_flow": "Data persistence, transactions, and replication flows",
        "deployment_flow": "Container lifecycle, orchestration, and infrastructure routing",
        "user_journey": "End-user interactive stages from client to data layer",
        "iot_pipeline": "Sensor telemetry ingestion, stream processing, and time-series storage",
        "incident_flow": "Failure propagation, circuit breaker tripping, and failover pathways",
        "business_process": "Multi-service workflow choreography and saga execution",
        "architecture_overview": "Comprehensive end-to-end distributed system components",
    },
    generic_fallbacks={
        "database": "PostgreSQL Primary Store ({stage})",
        "queue": "Apache Kafka Event Bus ({stage})",
        "cache": "Redis Cluster Cache ({stage})",
        "gateway": "Envoy Ingress Gateway ({stage})",
        "client": "Web Client Storefront ({stage})",
        "external": "External Partner API ({stage})",
        "default": "{stage} Core Service",
    },
    stage_palette={
        "service": "#A67C3D",
        "database": "#4CB8C4",
        "default": "#E5A93C",
    },
    blocklist_extra=set(),
    few_shot="""FEW-SHOT EXAMPLE 1: E-Commerce Transactional Checkout Flow
Input: "Design an asynchronous checkout processing pipeline with payment processing and stock reservations."
Output:
{
  "title": "Asynchronous Checkout & Payment Processing Engine",
  "description": "High-throughput e-commerce transactional pipeline handling distributed checkout, inventory reservation, third-party payment settlement, and asynchronous order fulfillment.",
  "confidence_score": 0.98,
  "assumptions": ["PostgreSQL runs with WAL replication to read-replica", "Kafka retains checkout events with 7-day log retention"],
  "warnings": ["Third-party payment gateway outages will queue events in dead-letter topic"],
  "scenes": [
    {
      "title": "Transactional Checkout Flow",
      "stages": [
        {
          "title": "Ingress & Edge Routing",
          "type": "client",
          "description": "Mobile and browser clients initiate HTTPS checkout sessions through Cloudflare edge protection.",
          "nodes": [
            {"id": "nextjs_client", "label": "Next.js Storefront Client", "type": "client", "description": "Client SPA dispatching checkout payloads"},
            {"id": "cloudflare_edge", "label": "Cloudflare WAF / Edge Gateway", "type": "gateway", "description": "TLS termination, DDoS mitigation, and edge rate-limiting"}
          ],
          "connections": [
            {"from_node": "nextjs_client", "to_node": "cloudflare_edge", "protocol": "HTTPS", "label": "POST /api/checkout"}
          ],
          "source_references": []
        },
        {
          "title": "Order Orchestration & Validation",
          "type": "service",
          "description": "API gateway routes authenticated checkout session to Go order orchestrator.",
          "nodes": [
            {"id": "cloudflare_edge", "label": "Cloudflare WAF / Edge Gateway", "type": "gateway"},
            {"id": "order_orchestrator", "label": "Order Orchestration Service", "type": "service", "description": "Stateless Go microservice coordinating checkout state"},
            {"id": "redis_inventory_lock", "label": "Redis Distributed Inventory Lock", "type": "cache", "description": "Redlock distributed mutex ensuring atomic stock reservations"}
          ],
          "connections": [
            {"from_node": "cloudflare_edge", "to_node": "order_orchestrator", "protocol": "gRPC", "label": "Validated Session Token"},
            {"from_node": "order_orchestrator", "to_node": "redis_inventory_lock", "protocol": "TCP", "label": "Atomic Stock Hold"}
          ],
          "source_references": []
        },
        {
          "title": "Payment Settlement & Event Decoupling",
          "type": "service",
          "description": "Settles payment with third-party gateway and emits asynchronous order event.",
          "nodes": [
            {"id": "order_orchestrator", "label": "Order Orchestration Service", "type": "service"},
            {"id": "stripe_gateway", "label": "Stripe Payments API Gateway", "type": "external", "description": "PCI-DSS compliant credit card authorization endpoint"},
            {"id": "kafka_order_events", "label": "Apache Kafka Order Events Topic", "type": "queue", "description": "Partitioned persistent event stream for order lifecycle"}
          ],
          "connections": [
            {"from_node": "order_orchestrator", "to_node": "stripe_gateway", "protocol": "HTTPS", "label": "Authorize & Capture Charge"},
            {"from_node": "order_orchestrator", "to_node": "kafka_order_events", "protocol": "AMQP", "label": "Emit OrderConfirmedEvent"}
          ],
          "source_references": []
        },
        {
          "title": "Persistent Ledger & Warehouse Dispatch",
          "type": "database",
          "description": "Fulfillment consumers consume order events and commit ACID ledger record.",
          "nodes": [
            {"id": "kafka_order_events", "label": "Apache Kafka Order Events Topic", "type": "queue"},
            {"id": "fulfillment_worker", "label": "Fulfillment Worker Cluster", "type": "service", "description": "Scalable background consumers dispatching warehouse tasks"},
            {"id": "postgres_primary", "label": "PostgreSQL Primary Ledger (ACID)", "type": "database", "description": "Multi-AZ relational database storing persistent orders and financial ledger"}
          ],
          "connections": [
            {"from_node": "kafka_order_events", "to_node": "fulfillment_worker", "protocol": "TCP", "label": "Consumer Group Batch Read"},
            {"from_node": "fulfillment_worker", "to_node": "postgres_primary", "protocol": "SQL", "label": "Commit Order Ledger"}
          ],
          "source_references": []
        }
      ]
    }
  ]
}

FEW-SHOT EXAMPLE 2: Real-Time Telemetry Ingestion Pipeline
Input: "IoT device telemetry streaming into time-series storage and real-time anomaly detection."
Output:
{
  "title": "High-Throughput IoT Telemetry & Anomaly Processing Mesh",
  "description": "Massively scalable time-series ingestion pipeline ingesting 100k events/sec from field sensors through Kafka and Apache Flink down to ClickHouse analytics.",
  "confidence_score": 0.97,
  "assumptions": ["Network edge proxies compress telemetry payloads with zstd", "Flink checkpointing guarantees exactly-once processing"],
  "warnings": ["Cold-storage archiving needed if data volume exceeds 5TB/month"],
  "scenes": [
    {
      "title": "Telemetry Streaming Pipeline",
      "stages": [
        {
          "title": "Edge Sensor Telemetry Ingress",
          "type": "client",
          "description": "Embedded sensor fleet transmits sensor metrics via MQTT over TLS.",
          "nodes": [
            {"id": "iot_sensor_fleet", "label": "Industrial IoT Sensor Fleet", "type": "client", "description": "Connected field telemetry devices emitting 100Hz sensor packets"},
            {"id": "emqx_broker", "label": "EMQX Clustered MQTT Broker", "type": "gateway", "description": "Distributed edge MQTT broker supporting millions of concurrent client connections"}
          ],
          "connections": [
            {"from_node": "iot_sensor_fleet", "to_node": "emqx_broker", "protocol": "TCP", "label": "TLS 1.3 MQTT Stream"}
          ],
          "source_references": []
        },
        {
          "title": "Distributed Buffering & Ingestion",
          "type": "queue",
          "description": "MQTT bridge replicates raw packet stream into partitioned Kafka cluster.",
          "nodes": [
            {"id": "emqx_broker", "label": "EMQX Clustered MQTT Broker", "type": "gateway"},
            {"id": "kafka_telemetry_bus", "label": "Apache Kafka Telemetry Topic", "type": "queue", "description": "Partitioned persistent event log buffering bursts"}
          ],
          "connections": [
            {"from_node": "emqx_broker", "to_node": "kafka_telemetry_bus", "protocol": "AMQP", "label": "Zero-Loss Replicate Stream"}
          ],
          "source_references": []
        },
        {
          "title": "Real-Time Anomaly Computation",
          "type": "service",
          "description": "Apache Flink computes tumbling window aggregates and detects thermal anomalies.",
          "nodes": [
            {"id": "kafka_telemetry_bus", "label": "Apache Kafka Telemetry Topic", "type": "queue"},
            {"id": "flink_streaming_engine", "label": "Apache Flink Stream Processor", "type": "service", "description": "Stateful streaming engine evaluating sliding anomaly thresholds"},
            {"id": "redis_hot_state", "label": "Redis In-Memory State Store", "type": "cache", "description": "Sub-millisecond sliding window anomaly cache"}
          ],
          "connections": [
            {"from_node": "kafka_telemetry_bus", "to_node": "flink_streaming_engine", "protocol": "TCP", "label": "Parallel Stream Partitions"},
            {"from_node": "flink_streaming_engine", "to_node": "redis_hot_state", "protocol": "TCP", "label": "Window State Mutation"}
          ],
          "source_references": []
        },
        {
          "title": "Columnar OLAP Storage & Dashboard Sync",
          "type": "database",
          "description": "Persists time-series records into columnar ClickHouse and streams live telemetry to Grafana.",
          "nodes": [
            {"id": "flink_streaming_engine", "label": "Apache Flink Stream Processor", "type": "service"},
            {"id": "clickhouse_olap", "label": "ClickHouse Columnar Analytics DB", "type": "database", "description": "Partitioned columnar store optimized for trillion-row aggregated queries"},
            {"id": "grafana_telemetry_ui", "label": "Grafana Real-Time Operations UI", "type": "client", "description": "Live engineering cockpit monitoring system health and alerts"}
          ],
          "connections": [
            {"from_node": "flink_streaming_engine", "to_node": "clickhouse_olap", "protocol": "SQL", "label": "Micro-batch Columnar Insert"},
            {"from_node": "clickhouse_olap", "to_node": "grafana_telemetry_ui", "protocol": "HTTPS", "label": "WebSocket Telemetry Push"}
          ],
          "source_references": []
        }
      ]
    }
  ]
}""",
)


BUSINESS_PROCESS = DomainPack(
    key="business_process",
    label_rules="""Node label names a concrete organisational actor, business system, or artefact — 2-5 words,
32 characters maximum, unique in the document. Never a bare category. Forbidden: Step, Process,
Task, System, Stage, Department, Person, Team, User, Approver, Review, Flow, Application.
Prefer the system of record by name ("Core Banking Ledger", "Salesforce Case Object",
"Documentum Archive") and the actor by role ("Loan Underwriter", "Ward Grievance Officer",
"Vendor Onboarding Analyst"). Never invent a vendor that the input does not imply.""",
    node_types=["actor", "system", "approval", "store", "queue", "external"],
    edge_protocols=["Manual", "Sync", "Async", "Batch", "API", "Approval", "Notification"],
    stage_types=["intake", "validation", "approval", "execution", "notification", "archive"],
    flow_focus_map={
        "approval_flow": "who approves what, and in which order",
        "case_lifecycle": "a single case from intake to archive",
        "handoff_flow": "the boundaries between teams",
        "exception_flow": "rejections, escalations, rework",
        "customer_journey": "what the requester experiences",
        "architecture_overview": "the whole process end to end",
    },
    generic_fallbacks={
        "actor": "Requesting Actor ({stage})",
        "system": "System of Record ({stage})",
        "approval": "Approval Queue ({stage})",
        "store": "Case Repository ({stage})",
        "queue": "Work Queue ({stage})",
        "external": "External Party ({stage})",
        "default": "{stage} Step",
    },
    stage_palette={
        "intake": "#4CB8C4",
        "validation": "#A67C3D",
        "approval": "#E5A93C",
        "execution": "#6E8B5C",
        "notification": "#C9D6E3",
        "archive": "#8A97A6",
    },
    blocklist_extra={
        "step",
        "process",
        "task",
        "stage",
        "department",
        "person",
        "team",
        "user",
        "approver",
        "review",
        "flow",
        "application",
        "case",
    },
    few_shot="""FEW-SHOT EXAMPLE: Retail Loan Approval Process
Input: "loan application approval with KYC and disbursement"
Output:
{"title":"Retail Loan Approval Process","description":"Application intake through KYC, underwriting and disbursement with a single system of record.","confidence_score":0.9,"assumptions":["KYC bureau responds within 8 seconds","Underwriter SLA is 2 business days"],"warnings":["Credit bureau outage blocks the validation stage entirely"],"scenes":[{"title":"Loan Approval","stages":[{"title":"Application Intake","type":"intake","description":"Applicant submits the loan request through the customer portal.","nodes":[{"id":"loan_applicant","label":"Loan Applicant","type":"actor","description":"Retail customer submitting a secured loan request"},{"id":"customer_portal","label":"Customer Loan Portal","type":"system","description":"Public web portal capturing application and documents"}],"connections":[{"from_node":"loan_applicant","to_node":"customer_portal","protocol":"Manual","label":"Submit application form"}],"source_references":[]},{"title":"Eligibility Check","type":"validation","description":"Portal verifies identity and pulls the credit bureau report.","nodes":[{"id":"customer_portal","label":"Customer Loan Portal","type":"system","description":"Public web portal capturing application and documents"},{"id":"kyc_service","label":"KYC Verification Service","type":"system","description":"Identity and document verification against government registries"},{"id":"credit_bureau","label":"Credit Bureau Bureau API","type":"external","description":"Third-party credit score and default history provider"}],"connections":[{"from_node":"customer_portal","to_node":"kyc_service","protocol":"API","label":"Verify identity documents"},{"from_node":"kyc_service","to_node":"credit_bureau","protocol":"Sync","label":"Pull credit report"}],"source_references":[]},{"title":"Underwriter Review","type":"approval","description":"A credit underwriter accepts, rejects or escalates the application.","nodes":[{"id":"credit_bureau","label":"Credit Bureau Bureau API","type":"external","description":"Third-party credit score and default history provider"},{"id":"underwriter","label":"Loan Underwriter","type":"actor","description":"Credit officer with delegated approval authority"},{"id":"approval_queue","label":"Credit Approval Queue","type":"queue","description":"Prioritised backlog ordered by exposure and SLA age"}],"connections":[{"from_node":"credit_bureau","to_node":"underwriter","protocol":"Async","label":"Score report delivered"},{"from_node":"underwriter","to_node":"approval_queue","protocol":"Approval","label":"Decision recorded"}],"source_references":[]},{"title":"Disbursement","type":"execution","description":"Approved amount is disbursed and the loan ledger is updated nightly.","nodes":[{"id":"core_banking","label":"Core Banking Disbursement","type":"system","description":"Ledgering system executing the disbursement instruction"},{"id":"loan_ledger","label":"Loan Ledger Archive","type":"store","description":"Immutable record of sanctioned loans and repayments"}],"connections":[{"from_node":"core_banking","to_node":"loan_ledger","protocol":"Batch","label":"Nightly ledger reconciliation"}],"source_references":[]}]}]}""",
)


DOMAIN_PACKS: dict[str, DomainPack] = {
    "engineering": ENGINEERING,
    "business_process": BUSINESS_PROCESS,
}

DEFAULT_DOMAIN = "engineering"


def get_domain_pack(domain: Optional[str]) -> DomainPack:
    """Returns domain pack for key, falling back to engineering if unspecified or unknown."""
    if not domain or not isinstance(domain, str):
        return DOMAIN_PACKS[DEFAULT_DOMAIN]
    return DOMAIN_PACKS.get(domain.strip().lower(), DOMAIN_PACKS[DEFAULT_DOMAIN])


def stage_color(domain: Optional[str], stage_type: str) -> str:
    """Returns the design-system token hex color for a stage in the selected domain."""
    pack = get_domain_pack(domain)
    st = (stage_type or "").strip().lower()
    return pack.stage_palette.get(st, pack.stage_palette.get("default", "#E5A93C"))
