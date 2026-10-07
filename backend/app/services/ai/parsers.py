import logging
import re
import json
from typing import Dict, Any, List, Optional, Set, Tuple
import yaml
import sqlglot
from sqlglot import exp

from app.schemas.ai_generation import (
    AiIntermediateRepresentation,
    AiSceneIntermediate,
    AiStageIntermediate,
    StageNodeSchema,
    StageConnectionSchema,
    AiSourceReferenceSchema,
)

logger = logging.getLogger(__name__)


def parse_openapi_spec(content: str, visual_style: str = "modern_dark") -> AiIntermediateRepresentation:
    """
    Deterministically parses an OpenAPI/Swagger JSON or YAML specification.
    Extracts actual paths, operations, servers, and models into nodes and connections.
    """
    try:
        spec = yaml.safe_load(content)
        if not isinstance(spec, dict):
            raise ValueError("Parsed spec is not a dictionary.")
    except Exception as err:
        logger.warning("YAML/JSON parse failed for OpenAPI spec: %s", err)
        spec = {}

    info = spec.get("info", {}) if isinstance(spec.get("info"), dict) else {}
    title = info.get("title") or "OpenAPI Service Architecture"
    description = info.get("description") or "Architecture schematic extracted from OpenAPI specification."

    paths = spec.get("paths", {}) if isinstance(spec.get("paths"), dict) else {}
    servers = spec.get("servers", []) if isinstance(spec.get("servers"), list) else []

    server_url = "API Gateway"
    if servers and isinstance(servers[0], dict) and servers[0].get("url"):
        server_url = servers[0]["url"]

    # Extract distinct resources from paths (e.g. /users/{id} -> "users")
    resources: Dict[str, List[Tuple[str, str, str]]] = {}
    for path, methods in paths.items():
        if not isinstance(methods, dict):
            continue
        # Extract first non-empty segment as resource group
        segments = [s for s in path.strip("/").split("/") if s and not s.startswith("{")]
        resource_name = segments[0] if segments else "api"

        for method, op_data in methods.items():
            if method.lower() not in ("get", "post", "put", "delete", "patch"):
                continue
            summary = ""
            if isinstance(op_data, dict):
                summary = op_data.get("summary") or op_data.get("operationId") or f"{method.upper()} {path}"
            else:
                summary = f"{method.upper()} {path}"
            
            if resource_name not in resources:
                resources[resource_name] = []
            resources[resource_name].append((method.upper(), path, summary))

    # Build nodes & connections
    nodes_map: Dict[str, StageNodeSchema] = {}
    connections: List[StageConnectionSchema] = []
    source_refs: List[AiSourceReferenceSchema] = []

    # Gateway node
    gw_id = "node_gateway"
    nodes_map[gw_id] = StageNodeSchema(
        id=gw_id,
        label=f"Gateway ({server_url[:24]})" if len(server_url) > 24 else f"Gateway ({server_url})",
        type="gateway",
        description="Ingress router and TLS/auth terminator",
    )

    # Client node
    client_id = "node_client"
    nodes_map[client_id] = StageNodeSchema(
        id=client_id,
        label="Web & Mobile Client",
        type="client",
        description="Consumer applications initiating authenticated HTTP requests",
    )
    connections.append(StageConnectionSchema(from_node=client_id, to_node=gw_id, protocol="HTTPS", label="REST Requests"))

    stages: List[AiStageIntermediate] = []

    # Stage 1: Ingress
    stages.append(
        AiStageIntermediate(
            title="Client Ingress & Routing",
            type="gateway",
            description=f"Client traffic arrives at {server_url} for validation and routing.",
            nodes=[nodes_map[client_id], nodes_map[gw_id]],
            connections=[connections[0]],
            source_references=[
                AiSourceReferenceSchema(uri="openapi.yaml", snippet=f"servers: [{server_url}]", confidence=1.0)
            ],
        )
    )

    # Stage 2..N: Create service nodes and stages for each resource group
    for res_name, ops in list(resources.items())[:5]:
        svc_id = f"svc_{res_name}"
        svc_label = f"{res_name.capitalize()} Service"
        nodes_map[svc_id] = StageNodeSchema(
            id=svc_id,
            label=svc_label,
            type="service",
            description=f"Handles {len(ops)} endpoint(s) for /{res_name}",
        )

        db_id = f"db_{res_name}"
        nodes_map[db_id] = StageNodeSchema(
            id=db_id,
            label=f"{res_name.capitalize()} Data Store",
            type="database",
            description=f"Persistent state storage for {res_name}",
        )

        stage_conn: List[StageConnectionSchema] = []
        # Representative endpoint connections
        for m, p, s in ops[:3]:
            stage_conn.append(StageConnectionSchema(from_node=gw_id, to_node=svc_id, protocol="HTTP", label=f"{m} {p}"))
        stage_conn.append(StageConnectionSchema(from_node=svc_id, to_node=db_id, protocol="SQL", label="Read/Write"))

        stages.append(
            AiStageIntermediate(
                title=f"{res_name.capitalize()} Domain Processing",
                type="service",
                description=f"Executes domain logic for {res_name} routes.",
                nodes=[nodes_map[gw_id], nodes_map[svc_id], nodes_map[db_id]],
                connections=stage_conn,
                source_references=[
                    AiSourceReferenceSchema(uri="openapi.yaml", snippet=f"{ops[0][0]} {ops[0][1]}", confidence=1.0)
                ],
            )
        )

    if len(stages) == 1:
        # If no paths were extracted, provide a minimal fallback stage
        svc_id = "svc_core"
        nodes_map[svc_id] = StageNodeSchema(id=svc_id, label="API Application Service", type="service")
        stages.append(
            AiStageIntermediate(
                title="Service Logic Tier",
                type="service",
                description="Backend service executing endpoints.",
                nodes=[nodes_map[gw_id], nodes_map[svc_id]],
                connections=[StageConnectionSchema(from_node=gw_id, to_node=svc_id, protocol="HTTP", label="Forward")],
            )
        )

    return AiIntermediateRepresentation(
        title=title,
        description=description,
        scenes=[AiSceneIntermediate(title="API Request Flow", stages=stages)],
        assumptions=["API gateway verifies bearer tokens.", "Endpoints operate over HTTPS."],
        warnings=[],
        confidence_score=0.98,
        used_fallback=False,
        provider_used="deterministic_parser",
    )


def parse_docker_compose_spec(content: str, visual_style: str = "modern_dark") -> AiIntermediateRepresentation:
    """
    Deterministically parses a Docker Compose specification.
    Extracts services, dependencies (depends_on), networks, and container roles.
    """
    try:
        data = yaml.safe_load(content)
        if not isinstance(data, dict):
            raise ValueError("Docker compose must be a YAML dictionary.")
    except Exception as err:
        logger.warning("YAML parse failed for Docker Compose: %s", err)
        data = {}

    services = data.get("services", {}) if isinstance(data.get("services"), dict) else {}
    if not services and isinstance(data, dict):
        # Check if services dictionary is at root without services key
        if any(k in data for k in ("image", "build", "ports")):
            services = {"app": data}

    nodes: Dict[str, StageNodeSchema] = {}
    edges: List[StageConnectionSchema] = []

    db_keywords = ("postgres", "mysql", "mariadb", "mongo", "db", "cockroach", "sqlite")
    cache_keywords = ("redis", "memcached")
    queue_keywords = ("kafka", "rabbitmq", "nats", "activemq", "sqs")
    gw_keywords = ("nginx", "traefik", "envoy", "caddy", "proxy", "kong", "gateway")

    for svc_name, cfg in services.items():
        if not isinstance(cfg, dict):
            cfg = {}
        image = str(cfg.get("image", "")).lower()
        name_lower = svc_name.lower()

        if any(k in image or k in name_lower for k in db_keywords):
            node_type = "database"
        elif any(k in image or k in name_lower for k in cache_keywords):
            node_type = "cache"
        elif any(k in image or k in name_lower for k in queue_keywords):
            node_type = "queue"
        elif any(k in image or k in name_lower for k in gw_keywords):
            node_type = "gateway"
        elif "frontend" in name_lower or "web" in name_lower or "client" in name_lower:
            node_type = "client"
        else:
            node_type = "service"

        ports = cfg.get("ports", [])
        port_desc = f"ports: {ports}" if ports else "internal network"
        nodes[svc_name] = StageNodeSchema(
            id=svc_name,
            label=svc_name,
            type=node_type,
            description=f"Docker service ({image or 'custom build'}) - {port_desc}",
        )

        depends_on = cfg.get("depends_on", [])
        if isinstance(depends_on, list):
            for dep in depends_on:
                if isinstance(dep, str):
                    edges.append(StageConnectionSchema(from_node=svc_name, to_node=dep, protocol="TCP", label="depends_on"))
        elif isinstance(depends_on, dict):
            for dep in depends_on.keys():
                edges.append(StageConnectionSchema(from_node=svc_name, to_node=dep, protocol="TCP", label="depends_on"))

    # Group into stages by tier
    gateways = [n for n in nodes.values() if n.type in ("gateway", "client")]
    services_tier = [n for n in nodes.values() if n.type == "service"]
    data_tier = [n for n in nodes.values() if n.type in ("database", "cache", "queue")]

    stages: List[AiStageIntermediate] = []

    if gateways:
        stages.append(
            AiStageIntermediate(
                title="Ingress & Gateway Tier",
                type="gateway",
                description="Entrypoint services routing external traffic into cluster.",
                nodes=gateways + services_tier[:2],
                connections=[e for e in edges if e.from_node in [g.id for g in gateways]],
            )
        )

    stages.append(
        AiStageIntermediate(
            title="Core Service Topology",
            type="service",
            description="Microservices executing application business processes.",
            nodes=(services_tier if services_tier else list(nodes.values())),
            connections=edges,
        )
    )

    if data_tier:
        stages.append(
            AiStageIntermediate(
                title="Storage & State Infrastructure",
                type="database",
                description="Containerized databases, message queues, and cache stores.",
                nodes=data_tier + (services_tier[-2:] if services_tier else []),
                connections=[e for e in edges if e.to_node in [d.id for d in data_tier]],
            )
        )

    return AiIntermediateRepresentation(
        title=f"Docker Compose Topology ({len(services)} services)",
        description="Multi-container cluster topology extracted deterministically from docker-compose.",
        scenes=[AiSceneIntermediate(title="Container Cluster", stages=stages)],
        assumptions=["Services resolve hostnames via Docker internal DNS network."],
        warnings=[],
        confidence_score=0.97,
        used_fallback=False,
        provider_used="deterministic_parser",
    )


def parse_sql_ddl_spec(content: str, visual_style: str = "modern_dark") -> AiIntermediateRepresentation:
    """
    Deterministically parses SQL DDL using sqlglot.
    Extracts tables as database nodes and foreign key constraints as connections.
    """
    tables: Dict[str, List[str]] = {}
    foreign_keys: List[Tuple[str, str, str]] = []  # (from_table, to_table, col_name)

    try:
        statements = sqlglot.parse(content)
        for stmt in statements:
            if not stmt:
                continue
            if isinstance(stmt, exp.Create):
                tbl_node = stmt.find(exp.Table)
                table_name = tbl_node.name if tbl_node else ""
                table_name = table_name.strip('"\'`')
                if table_name and table_name not in tables:
                    tables[table_name] = []

                # Find columns
                for col in stmt.find_all(exp.ColumnDef):
                    col_name = col.this.name if hasattr(col.this, "name") else str(col.this)
                    tables[table_name].append(col_name)

                # Find all foreign key references (both table-level and column-level)
                for ref in stmt.find_all(exp.Reference):
                    tbl_ref = ref.find(exp.Table)
                    target_table = tbl_ref.name if tbl_ref else ""
                    target_table = target_table.strip('"\'`')

                    col_name = "ref"
                    parent = ref.parent
                    if parent and hasattr(parent, "this") and hasattr(parent.this, "name"):
                        col_name = parent.this.name

                    if target_table and target_table != table_name:
                        foreign_keys.append((table_name, target_table, col_name))

    except Exception as err:
        logger.warning("sqlglot parsing failed on DDL content: %s", err)

    # Fallback regex extraction if sqlglot didn't find tables
    if not tables:
        tbl_matches = re.findall(r"create\s+table\s+(?:if\s+not\s+exists\s+)?([a-zA-Z0-9_\"\`]+)", content, re.IGNORECASE)
        for tbl in tbl_matches:
            clean_tbl = tbl.strip('"\'`')
            tables[clean_tbl] = []

        fk_matches = re.findall(r"foreign\s+key\s*\(([^\)]+)\)\s*references\s+([a-zA-Z0-9_\"\`]+)", content, re.IGNORECASE)
        for fk_col, target in fk_matches:
            if tbl_matches:
                foreign_keys.append((tbl_matches[-1].strip('"\'`'), target.strip('"\'`'), fk_col.strip()))

    nodes: List[StageNodeSchema] = []
    connections: List[StageConnectionSchema] = []

    for t_name, cols in tables.items():
        col_preview = f"({', '.join(cols[:4])}{'...' if len(cols) > 4 else ''})" if cols else ""
        nodes.append(
            StageNodeSchema(
                id=f"tbl_{t_name}",
                label=f"{t_name} table",
                type="database",
                description=f"Relational entity {col_preview}",
            )
        )

    for src_t, tgt_t, col_name in foreign_keys:
        connections.append(
            StageConnectionSchema(
                from_node=f"tbl_{src_t}",
                to_node=f"tbl_{tgt_t}",
                protocol="FK",
                label=f"references {tgt_t} ({col_name})",
            )
        )

    stages = [
        AiStageIntermediate(
            title="Entity-Relationship Relational Model",
            type="database",
            description=f"Normalized relational schema containing {len(tables)} tables and {len(connections)} foreign keys.",
            nodes=nodes,
            connections=connections,
        )
    ]

    return AiIntermediateRepresentation(
        title=f"SQL Relational Schema ({len(tables)} Tables)",
        description="Parsed relational entity structure generated deterministically via SQL DDL analysis.",
        scenes=[AiSceneIntermediate(title="Data Schema", stages=stages)],
        assumptions=["Tables enforce referential integrity via foreign key constraints."],
        warnings=[],
        confidence_score=0.98,
        used_fallback=False,
        provider_used="deterministic_parser",
    )


def parse_mermaid_spec(content: str, visual_style: str = "modern_dark") -> AiIntermediateRepresentation:
    """
    Deterministically parses Mermaid diagrams (graph, flowchart, sequenceDiagram).
    Extracts nodes, labels, and directional edges.
    """
    nodes_map: Dict[str, StageNodeSchema] = {}
    connections: List[StageConnectionSchema] = []

    lines = content.strip().splitlines()
    for line in lines:
        line_clean = line.strip()
        if not line_clean or line_clean.startswith("%%") or line_clean.startswith("graph ") or line_clean.startswith("flowchart ") or line_clean.startswith("sequenceDiagram"):
            continue

        # Check for sequence diagram message: A ->> B: text
        seq_match = re.match(r"([A-Za-z0-9_-]+)\s*->>\s*([A-Za-z0-9_-]+)\s*:\s*(.*)", line_clean)
        if seq_match:
            src, tgt, msg = seq_match.groups()
            if src not in nodes_map:
                nodes_map[src] = StageNodeSchema(id=src, label=src, type="service")
            if tgt not in nodes_map:
                nodes_map[tgt] = StageNodeSchema(id=tgt, label=tgt, type="service")
            connections.append(StageConnectionSchema(from_node=src, to_node=tgt, protocol="Event", label=msg.strip()))
            continue

        # Check for edge: NodeA -->|label| NodeB or NodeA --> NodeB
        edge_match = re.search(r"([A-Za-z0-9_]+)(?:\[.*?\]|\(.*?\))?\s*(?:-->|---|==>|-\.->)(?:\|([^|]+)\|)?\s*([A-Za-z0-9_]+)(?:\[.*?\]|\(.*?\))?", line_clean)
        if edge_match:
            src, edge_lbl, tgt = edge_match.groups()
            edge_lbl = edge_lbl.strip() if edge_lbl else "Connects"
            connections.append(StageConnectionSchema(from_node=src, to_node=tgt, protocol="Flow", label=edge_lbl))

        # Check for node definitions: NodeA[Label] or NodeA[(DB)] or NodeA((Circle))
        node_defs = re.findall(r"([A-Za-z0-9_]+)\s*(?:\[|\(\[|\{\{|\(\()([^\]\)\}]*)(?:\]|\)\]|\}\}|\)\))", line_clean)
        for n_id, n_label in node_defs:
            n_label_clean = n_label.strip()
            lower_lbl = n_label_clean.lower()
            if any(k in lower_lbl for k in ("db", "database", "postgres", "sql", "data")):
                n_type = "database"
            elif any(k in lower_lbl for k in ("client", "user", "browser", "app")):
                n_type = "client"
            elif any(k in lower_lbl for k in ("gateway", "proxy", "waf", "ingress")):
                n_type = "gateway"
            elif any(k in lower_lbl for k in ("queue", "kafka", "mq", "stream")):
                n_type = "queue"
            else:
                n_type = "service"

            nodes_map[n_id] = StageNodeSchema(id=n_id, label=n_label_clean or n_id, type=n_type)

    # Ensure all endpoints in connections have a node
    for c in connections:
        if c.from_node not in nodes_map:
            nodes_map[c.from_node] = StageNodeSchema(id=c.from_node, label=c.from_node, type="service")
        if c.to_node not in nodes_map:
            nodes_map[c.to_node] = StageNodeSchema(id=c.to_node, label=c.to_node, type="service")

    nodes_list = list(nodes_map.values())
    stages = [
        AiStageIntermediate(
            title="Mermaid Flow Architecture",
            type="service",
            description=f"Parsed diagram featuring {len(nodes_list)} nodes and {len(connections)} connections.",
            nodes=nodes_list,
            connections=connections,
        )
    ]

    return AiIntermediateRepresentation(
        title="Mermaid Diagram Schematic",
        description="Visual schematic converted deterministically from Mermaid diagram source.",
        scenes=[AiSceneIntermediate(title="Diagram Flow", stages=stages)],
        assumptions=["Diagram edges represent forward operational flow."],
        warnings=[],
        confidence_score=0.96,
        used_fallback=False,
        provider_used="deterministic_parser",
    )
