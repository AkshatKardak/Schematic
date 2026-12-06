"""Deterministic composable architecture registry.

Converts 3 simple, skippable non-engineer choices (what you're building, who uses it,
and selected capabilities) into a validated graph of deduplicated nodes, typed edges,
and stage camera presets — with zero LLM calls required.
"""
from __future__ import annotations

import re
from typing import Any

from app.core.config import settings

BUILDING_OPTIONS: dict[str, dict[str, Any]] = {
    "web_app": {
        "title": "Web App",
        "client_label": "Web Browser",
        "gateway_label": "Web Entry Gate",
        "core_id": "app_server",
        "core_label": "App Server",
        "core_desc": "Handles requests, business rules, and user sessions",
        "template_type": "hub_spoke",
        "domain": "engineering",
    },
    "online_store": {
        "title": "Online Store",
        "client_label": "Storefront",
        "gateway_label": "Store Gate",
        "core_id": "store_core",
        "core_label": "Cart Engine",
        "core_desc": "Manages product listings, inventory holds, and checkout",
        "template_type": "linear_pipeline",
        "domain": "engineering",
    },
    "mobile_app": {
        "title": "Mobile App",
        "client_label": "Mobile App",
        "gateway_label": "Mobile Gate",
        "core_id": "mobile_backend",
        "core_label": "Mobile Server",
        "core_desc": "Serves mobile screens and offline sync requests",
        "template_type": "hub_spoke",
        "domain": "engineering",
    },
    "saas_tool": {
        "title": "Team Portal",
        "client_label": "Web Portal",
        "gateway_label": "Access Gate",
        "core_id": "workspace_api",
        "core_label": "Workspace API",
        "core_desc": "Manages shared workspaces, settings, and workflows",
        "template_type": "hub_spoke",
        "domain": "engineering",
    },
    "approval_workflow": {
        "title": "Intake & Review",
        "client_label": "Intake Portal",
        "gateway_label": "Intake Gate",
        "core_id": "workflow_router",
        "core_label": "Case Router",
        "core_desc": "Routes requests through review rules and notifications",
        "template_type": "linear_pipeline",
        "domain": "business_process",
    },
    "api_service": {
        "title": "Data API",
        "client_label": "App Callers",
        "gateway_label": "API Gate",
        "core_id": "api_engine",
        "core_label": "API Handler",
        "core_desc": "Validates incoming requests and coordinates data storage",
        "template_type": "linear_pipeline",
        "domain": "engineering",
    },
}

AUDIENCE_OPTIONS: dict[str, dict[str, Any]] = {
    "customers": {
        "label": "Public Customers",
        "is_public": True,
        "has_auth": True,
        "client_prefix": "Customer",
        "gateway_redundancy": 2,
    },
    "internal_team": {
        "label": "Internal Team",
        "is_public": False,
        "has_auth": True,
        "client_prefix": "Team",
        "gateway_redundancy": 1,
    },
    "partners": {
        "label": "External Partners",
        "is_public": True,
        "has_auth": True,
        "client_prefix": "Partner",
        "gateway_redundancy": 2,
    },
    "automated": {
        "label": "Automated Jobs",
        "is_public": False,
        "has_auth": True,
        "client_prefix": "Auto",
        "gateway_redundancy": 1,
    },
}

CAPABILITY_OPTIONS: dict[str, dict[str, Any]] = {
    "user_accounts": {
        "label": "Sign-In & Accounts",
        "nodes": [
            {
                "id": "auth_service",
                "label": "Sign-In Service",
                "node_type": "service",
                "redundancy": 2,
                "description": "Verifies logins, passwords, and access permissions",
            },
            {
                "id": "session_cache",
                "label": "Remembers who signed in",
                "node_type": "cache",
                "redundancy": 1,
                "description": "Keeps active logins fast without re-asking every click",
            },
        ],
        "edges": [
            {"from_node": "gateway", "to_node": "auth_service", "protocol": "gRPC", "latency_ms": 12, "label": "Check Identity"},
            {"from_node": "auth_service", "to_node": "session_cache", "protocol": "TCP", "latency_ms": 4, "label": "Session Lookup"},
        ],
    },
    "payments": {
        "label": "Payments & Billing",
        "nodes": [
            {
                "id": "payment_service",
                "label": "Billing Service",
                "node_type": "service",
                "redundancy": 1,
                "description": "Coordinates invoices, charges, and payment webhooks",
            },
            {
                "id": "payment_provider",
                "label": "Card Processor",
                "node_type": "external",
                "redundancy": 2,
                "is_public": False,
                "description": "Processes card payments securely off-site",
            },
        ],
        "edges": [
            {"from_node": "core", "to_node": "payment_service", "protocol": "gRPC", "latency_ms": 18, "label": "Start Payment"},
            {"from_node": "payment_service", "to_node": "payment_provider", "protocol": "HTTPS", "latency_ms": 85, "label": "Authorize Card"},
            {"from_node": "payment_service", "to_node": "primary_db", "protocol": "SQL", "latency_ms": 22, "label": "Save Receipt"},
        ],
    },
    "file_uploads": {
        "label": "File Uploads",
        "nodes": [
            {
                "id": "file_storage",
                "label": "File Vault",
                "node_type": "database",
                "redundancy": 2,
                "description": "Stores documents, images, and uploaded files safely",
            },
        ],
        "edges": [
            {"from_node": "core", "to_node": "file_storage", "protocol": "HTTPS", "latency_ms": 45, "label": "Store Uploaded File"},
        ],
    },
    "notifications": {
        "label": "Emails & Alerts",
        "nodes": [
            {
                "id": "alert_queue",
                "label": "Alerts Waiting to Send",
                "node_type": "queue",
                "redundancy": 2,
                "description": "Holds outgoing alerts so slow email delivery never delays users",
            },
            {
                "id": "email_worker",
                "label": "Email Sender",
                "node_type": "service",
                "redundancy": 1,
                "description": "Picks queued messages and dispatches emails or notifications",
            },
        ],
        "edges": [
            {"from_node": "core", "to_node": "alert_queue", "protocol": "AMQP", "latency_ms": 8, "label": "Queue Alert"},
            {"from_node": "alert_queue", "to_node": "email_worker", "protocol": "AMQP", "latency_ms": 10, "label": "Deliver Notification"},
        ],
    },
    "live_updates": {
        "label": "Live Updates",
        "nodes": [
            {
                "id": "realtime_hub",
                "label": "Live Updates",
                "node_type": "gateway",
                "redundancy": 1,
                "description": "Pushes live changes directly to open user screens",
            },
        ],
        "edges": [
            {"from_node": "core", "to_node": "realtime_hub", "protocol": "WebSocket", "latency_ms": 6, "label": "Broadcast Event"},
            {"from_node": "realtime_hub", "to_node": "client", "protocol": "WebSocket", "latency_ms": 12, "label": "Live Push"},
        ],
    },
    "ai_features": {
        "label": "Smart Search / AI",
        "nodes": [
            {
                "id": "search_index",
                "label": "Search Index",
                "node_type": "database",
                "redundancy": 1,
                "description": "Finds matching items by meaning as well as exact words",
            },
            {
                "id": "assistant_api",
                "label": "AI Service",
                "node_type": "external",
                "redundancy": 2,
                "description": "Generates summaries and smart suggestions on demand",
            },
        ],
        "edges": [
            {"from_node": "core", "to_node": "search_index", "protocol": "gRPC", "latency_ms": 25, "label": "Semantic Lookup"},
            {"from_node": "core", "to_node": "assistant_api", "protocol": "HTTPS", "latency_ms": 140, "label": "Generate Summary"},
        ],
    },
    "scheduled_reports": {
        "label": "Reports",
        "nodes": [
            {
                "id": "report_worker",
                "label": "Report Builder",
                "node_type": "service",
                "redundancy": 1,
                "description": "Builds summaries on a schedule without slowing live users",
            },
        ],
        "edges": [
            {"from_node": "report_worker", "to_node": "primary_db", "protocol": "SQL", "latency_ms": 55, "label": "Read Summary Data"},
        ],
    },
    "approvals": {
        "label": "Sign-Offs",
        "nodes": [
            {
                "id": "review_desk",
                "label": "Approval Desk",
                "node_type": "service",
                "redundancy": 1,
                "description": "Holds items awaiting manager or compliance approval",
            },
        ],
        "edges": [
            {"from_node": "core", "to_node": "review_desk", "protocol": "Manual Review", "latency_ms": 35, "label": "Assign for Sign-Off"},
            {"from_node": "review_desk", "to_node": "primary_db", "protocol": "SQL", "latency_ms": 20, "label": "Record Decision"},
        ],
    },
    "audit_trail": {
        "label": "Activity Log",
        "nodes": [
            {
                "id": "audit_archive",
                "label": "Activity Ledger",
                "node_type": "database",
                "redundancy": 2,
                "description": "Stores an unchangeable history of important changes",
            },
        ],
        "edges": [
            {"from_node": "core", "to_node": "audit_archive", "protocol": "SQL", "latency_ms": 24, "label": "Append History Row"},
        ],
    },
}


def assemble(answers: dict[str, Any] | None = None) -> dict[str, Any]:
    """Deterministically assemble a complete, validated node/edge/stage graph from tap answers."""
    ans = dict(answers or {})
    building_key = str(ans.get("building") or "web_app").strip()
    if building_key not in BUILDING_OPTIONS:
        building_key = "web_app"
    audience_key = str(ans.get("audience") or "customers").strip()
    if audience_key not in AUDIENCE_OPTIONS:
        audience_key = "customers"

    raw_caps = ans.get("capabilities")
    if isinstance(raw_caps, list):
        caps = [str(c).strip() for c in raw_caps if str(c).strip() in CAPABILITY_OPTIONS]
    else:
        caps = []
    if not caps:
        caps = ["user_accounts"]

    b_spec = BUILDING_OPTIONS[building_key]
    a_spec = AUDIENCE_OPTIONS[audience_key]
    custom_title = str(ans.get("title") or "").strip()
    advanced = ans.get("advanced_overrides") if isinstance(ans.get("advanced_overrides"), dict) else {}

    title = custom_title or f"{a_spec['label']} {b_spec['title']}"
    db_redundancy = 2 if advanced.get("high_availability_db") else 1
    core_redundancy = max(1, int(advanced.get("core_redundancy", 1))) if str(advanced.get("core_redundancy", "")).isdigit() else 1

    # Core backbone nodes
    nodes_map: dict[str, dict[str, Any]] = {}

    def _infer_kind_and_action(nid: str, ntype: str) -> tuple[str, str]:
        if ntype == "client":
            return ("phone" if building_key == "mobile_app" else "website"), "arrives"
        if ntype == "gateway":
            return "website", "checks"
        if ntype == "cache":
            return "clock", "checks"
        if ntype == "queue":
            return "message", "notifies"
        if ntype == "database":
            return "vault", "stores"
        if ntype == "external":
            return "payment", "pays"
        if "payment" in nid or "billing" in nid:
            return "payment", "pays"
        if "review" in nid or "approval" in nid:
            return "team", "approves"
        if "email" in nid or "alert" in nid:
            return "message", "notifies"
        if "report" in nid:
            return "delivery", "delivers"
        return "brain", "checks"

    def add_node(node_dict: dict[str, Any]) -> None:
        nid = node_dict["id"]
        if nid not in nodes_map:
            desc = node_dict.get("description", "")
            ntype = node_dict.get("node_type", "service")
            skind, saction = _infer_kind_and_action(nid, ntype)
            nodes_map[nid] = {
                "id": nid,
                "label": node_dict["label"],
                "node_type": ntype,
                "redundancy": int(node_dict.get("redundancy", 1)),
                "is_public": bool(node_dict.get("is_public", False)),
                "has_auth": bool(node_dict.get("has_auth", True)),
                "meta": {
                    "description": desc,
                    "role": desc,
                    "kind": skind,
                    "action": saction,
                },
            }

    add_node({
        "id": "client",
        "label": f"{a_spec['client_prefix']} {b_spec['client_label']}".replace("Customer Customer ", "Customer "),
        "node_type": "client",
        "redundancy": 2,
        "is_public": a_spec["is_public"],
        "has_auth": False,
        "description": f"Used directly by {a_spec['label'].lower()}",
    })
    add_node({
        "id": "gateway",
        "label": b_spec["gateway_label"],
        "node_type": "gateway",
        "redundancy": a_spec["gateway_redundancy"],
        "is_public": a_spec["is_public"],
        "has_auth": a_spec["has_auth"],
        "description": "Entry checkpoint protecting the app from overload or bad requests",
    })
    add_node({
        "id": "core",
        "label": b_spec["core_label"],
        "node_type": "service",
        "redundancy": core_redundancy,
        "is_public": False,
        "has_auth": True,
        "description": b_spec["core_desc"],
    })
    add_node({
        "id": "primary_db",
        "label": "Main Database",
        "node_type": "database",
        "redundancy": db_redundancy,
        "is_public": False,
        "has_auth": True,
        "description": "Primary structured storage for accounts, records, and state",
    })

    edges_map: dict[tuple[str, str, str], dict[str, Any]] = {}

    used_edge_ids: set[str] = set()

    def add_edge(edge_dict: dict[str, Any]) -> None:
        src = edge_dict["from_node"]
        dst = edge_dict["to_node"]
        if src not in nodes_map or dst not in nodes_map:
            return
        proto = str(edge_dict.get("protocol") or "HTTPS")
        key = (src, dst, proto)
        if key not in edges_map:
            base_id = str(edge_dict.get("id") or f"{src}->{dst}")
            edge_id = base_id if base_id not in used_edge_ids else f"{base_id}:{proto.lower()}"
            used_edge_ids.add(edge_id)
            edges_map[key] = {
                "id": edge_id,
                "from_node": src,
                "to_node": dst,
                "protocol": proto,
                "latency_ms": int(edge_dict.get("latency_ms", 20)),
                "label": edge_dict.get("label") or proto,
            }

    add_edge({"from_node": "client", "to_node": "gateway", "protocol": "HTTPS", "latency_ms": 25, "label": "Open App / Send Request"})
    add_edge({"from_node": "gateway", "to_node": "core", "protocol": "HTTPS", "latency_ms": 15, "label": "Forward Valid Traffic"})
    add_edge({"from_node": "core", "to_node": "primary_db", "protocol": "SQL", "latency_ms": 22, "label": "Read & Save Records"})

    cap_node_ids: list[str] = []
    cap_labels: list[str] = []
    for cap_key in sorted(dict.fromkeys(caps)):
        cap_spec = CAPABILITY_OPTIONS[cap_key]
        cap_labels.append(cap_spec["label"])
        for nd in cap_spec["nodes"]:
            add_node(nd)
            if nd["id"] not in cap_node_ids:
                cap_node_ids.append(nd["id"])
        for ed in cap_spec["edges"]:
            add_edge(ed)

    nodes = list(nodes_map.values())
    edges = list(edges_map.values())

    # Camera / narrative presets pointing to deduplicated nodes
    def stage_edges_for(focus_ids: list[str]) -> list[dict[str, Any]]:
        focus_set = set(focus_ids)
        return [e for e in edges if e["from_node"] in focus_set or e["to_node"] in focus_set]

    entry_focus = ["client", "gateway", "core"]
    entry_edges = stage_edges_for(entry_focus)

    feature_focus = list(dict.fromkeys(["core"] + (cap_node_ids if cap_node_ids else ["primary_db"])))
    feature_edges = stage_edges_for(feature_focus)

    storage_focus = list(
        dict.fromkeys(
            ["core", "primary_db"]
            + [nid for nid in nodes_map if nodes_map[nid]["node_type"] in {"database", "queue"} and nid != "primary_db"]
        )
    )
    storage_edges = stage_edges_for(storage_focus)

    stages = [
        {
            "title": "1. Entry & Check",
            "description": f"Requests from {a_spec['label'].lower()} enter through {nodes_map['gateway']['label']} first.",
            "presenter_notes": "Requests arrive at the front doorway and pass basic safety checks first.",
            "color": "#4CB8C4",
            "focus_node_ids": entry_focus,
            "focus_edge_ids": [e["id"] for e in entry_edges],
            "nodes": [nodes_map[nid] for nid in entry_focus if nid in nodes_map],
            "connections": entry_edges,
        },
        {
            "title": "2. Main Features",
            "description": f"{b_spec['core_label']} handles {', '.join(cap_labels).lower()}.",
            "presenter_notes": "Your main app handles the core features and coordinates each user request.",
            "color": "#A67C3D",
            "focus_node_ids": feature_focus,
            "focus_edge_ids": [e["id"] for e in feature_edges],
            "nodes": [nodes_map[nid] for nid in feature_focus if nid in nodes_map],
            "connections": feature_edges,
        },
        {
            "title": "3. Saving & Follow-Up",
            "description": "Saved records and follow-up work finish reliably without losing requests.",
            "presenter_notes": "Important data is saved safely so background tasks can finish without losing work.",
            "color": "#6E8B5C",
            "focus_node_ids": storage_focus,
            "focus_edge_ids": [e["id"] for e in storage_edges],
            "nodes": [nodes_map[nid] for nid in storage_focus if nid in nodes_map],
            "connections": storage_edges,
        },
    ]

    defaults_applied = [
        "Traffic enters over encrypted HTTPS.",
        "Managed SQL database holds primary records (1 active copy unless failover enabled).",
        f"Chosen capabilities: {', '.join(cap_labels)}.",
    ]
    if building_key not in ans:
        defaults_applied.append("Skipped type defaulted to Web Application.")
    if audience_key not in ans:
        defaults_applied.append("Skipped audience defaulted to Public Customers.")

    from app.services.architecture.story_recipes import build_local_story

    story_prompt = f"{title} {' '.join(cap_labels)}"
    story_spec = build_local_story(story_prompt, answers={**ans, "title": title})
    story_dump = story_spec.model_dump(by_alias=True)

    config_json = {
        "template": b_spec["template_type"],
        "stages": stages,
        "nodes": nodes,
        "edges": edges,
        "story": story_dump,
        "narrative_shape": story_dump["narrative_shape"],
        "theme": {"primary": "#A67C3D", "background": "#0E2238"},
    }

    return {
        "title": title,
        "template_type": b_spec["template_type"],
        "domain": b_spec["domain"],
        "nodes": nodes,
        "edges": edges,
        "stages": stages,
        "defaults_applied": defaults_applied,
        "config_json": config_json,
        "story": story_dump,
    }


def _has_word(text: str, words: tuple[str, ...]) -> bool:
    return any(re.search(rf"\b{re.escape(w)}\b", text) for w in words)


def suggest_chips_from_prompt(prompt: str) -> dict[str, Any]:
    """
    Deterministically map an optional plain-text description to registry chips.
    Uses strict word-boundary checks so e.g. 'email' never matches 'ai' and 'metadata' never matches 'data'.
    """
    text = (prompt or "").strip().lower()
    has_ai_key = bool(getattr(settings, "GEMINI_API_KEY", "") or getattr(settings, "GROQ_API_KEY", ""))

    building = "web_app"
    if _has_word(text, ("store", "shop", "ecommerce", "checkout", "cart", "marketplace", "orders")):
        building = "online_store"
    elif _has_word(text, ("mobile", "ios", "android", "phone")):
        building = "mobile_app"
    elif _has_word(text, ("approval", "approvals", "claim", "claims", "intake", "application", "onboarding", "grievance")):
        building = "approval_workflow"
    elif _has_word(text, ("saas", "portal", "workspace", "dashboard")):
        building = "saas_tool"
    elif _has_word(text, ("api", "webhook", "webhooks", "backend")):
        building = "api_service"

    audience = "customers"
    if _has_word(text, ("internal", "staff", "employees", "team", "admin", "admins")):
        audience = "internal_team"
    elif _has_word(text, ("partner", "partners", "vendors", "suppliers")):
        audience = "partners"
    elif _has_word(text, ("cron", "batch", "scheduled", "nightly", "automated")):
        audience = "automated"

    capabilities: list[str] = []
    if _has_word(text, ("login", "signin", "sign-in", "account", "accounts", "auth", "authentication", "password", "sso")):
        capabilities.append("user_accounts")
    if _has_word(text, ("pay", "payment", "payments", "stripe", "billing", "invoice", "invoices", "checkout", "subscription")):
        capabilities.append("payments")
    if _has_word(text, ("upload", "uploads", "file", "files", "image", "images", "video", "photo", "photos", "document", "documents", "pdf")):
        capabilities.append("file_uploads")
    if _has_word(text, ("email", "emails", "notification", "notifications", "alert", "alerts", "sms")):
        capabilities.append("notifications")
    if _has_word(text, ("live", "realtime", "real-time", "websocket", "chat", "stream", "streaming")):
        capabilities.append("live_updates")
    if _has_word(text, ("ai", "llm", "chatbot", "semantic", "rag", "assistant", "copilot")):
        capabilities.append("ai_features")
    if _has_word(text, ("report", "reports", "analytics", "nightly", "schedule", "scheduled", "export")):
        capabilities.append("scheduled_reports")
    if _has_word(text, ("approve", "approval", "approvals", "review", "signoff", "sign-off")):
        capabilities.append("approvals")
    if _has_word(text, ("audit", "history", "compliance", "ledger", "log", "logs")):
        capabilities.append("audit_trail")

    if not capabilities:
        capabilities = ["user_accounts"]

    return {
        "building": building,
        "audience": audience,
        "capabilities": capabilities,
        "ai_limited": not has_ai_key,
        "note": (
            ""
            if has_ai_key
            else "Suggestions may be limited without a model API key; chips were pre-selected deterministically."
        ),
    }
