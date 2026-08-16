import json
import logging
import urllib.request
import urllib.error
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field

from app.core.config import settings

logger = logging.getLogger(__name__)


class GenerateSceneRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=2000)
    project_id: Optional[str] = None


class GeneratedNode(BaseModel):
    id: str
    label: str
    type: str = "service"
    position: List[float] = Field(default_factory=lambda: [0.0, 0.0, 0.0])
    color: Optional[str] = "#4CB8C4"


class GeneratedEdge(BaseModel):
    from_node: str
    to_node: str
    label: Optional[str] = None
    animated: bool = True


class GeneratedStage(BaseModel):
    id: str
    title: str
    description: str
    order: int
    focus_node_ids: List[str] = Field(default_factory=list)


class GeneratedSceneConfig(BaseModel):
    title: str
    description: str
    nodes: List[GeneratedNode]
    edges: List[GeneratedEdge]
    stages: List[GeneratedStage]


class GenerateSceneResponse(BaseModel):
    scene_config: GeneratedSceneConfig


SYSTEM_PROMPT = """
You are an expert 3D systems architect and schematic diagram generator.
Convert the user's natural language system architecture prompt into a structured 3D spatial node graph with sequential stages.

Return ONLY a valid, raw JSON object (no markdown fences, no explanatory text) matching this JSON Schema:
{
  "title": "Short descriptive title",
  "description": "Clear 1-2 sentence description of the system flow",
  "nodes": [
    {
      "id": "node_1",
      "label": "Display Name",
      "type": "database | service | queue | client | auth | cloud | sensor",
      "position": [x_float, y_float, z_float],
      "color": "#HEX"
    }
  ],
  "edges": [
    {
      "from_node": "node_1",
      "to_node": "node_2",
      "label": "Action/Protocol",
      "animated": true
    }
  ],
  "stages": [
    {
      "id": "stage_1",
      "title": "Stage Title",
      "description": "Detailed explanation of what happens in this stage",
      "order": 1,
      "focus_node_ids": ["node_1"]
    }
  ]
}

Layout guidelines:
- Space nodes across 3D coordinates (X between -15 and 15, Y between -6 and 6, Z between -30 and 0).
- Assign contrasting architectural colors (#4CB8C4 cyan, #A67C3D brass, #6E8B5C olive, #C9D6E3 chalk, #D9415D oxide red).
- Create 3 to 6 logical sequential stages that walk through the end-to-end data flow.
"""


def generate_fallback_scene_config(prompt: str) -> GeneratedSceneConfig:
    """Deterministic, high-quality fallback generator when Gemini API is unavailable or offline."""
    prompt_lower = prompt.lower()

    if "iot" in prompt_lower or "sensor" in prompt_lower:
        title = "IoT Sensor Mesh to Cloud Ingestion"
        description = "Telemetry stream from edge nodes passing through MQTT broker and landing in time-series storage."
        nodes = [
            GeneratedNode(id="n_sensor", label="Edge Sensor Fleet", type="sensor", position=[-10.0, 2.0, 0.0], color="#4CB8C4"),
            GeneratedNode(id="n_gateway", label="MQTT Mesh Gateway", type="queue", position=[-3.0, 0.0, -8.0], color="#A67C3D"),
            GeneratedNode(id="n_processor", label="Stream Processor", type="service", position=[4.0, 2.0, -16.0], color="#6E8B5C"),
            GeneratedNode(id="n_database", label="InfluxDB Telemetry Store", type="database", position=[11.0, -1.0, -24.0], color="#C9D6E3"),
        ]
        edges = [
            GeneratedEdge(from_node="n_sensor", to_node="n_gateway", label="Raw Telemetry", animated=True),
            GeneratedEdge(from_node="n_gateway", to_node="n_processor", label="Batched Packets", animated=True),
            GeneratedEdge(from_node="n_processor", to_node="n_database", label="Timeseries Write", animated=True),
        ]
        stages = [
            GeneratedStage(id="s1", title="Edge Ingestion", description="Sensors emit UDP/MQTT telemetry every 100ms.", order=1, focus_node_ids=["n_sensor"]),
            GeneratedStage(id="s2", title="Gateway Aggregation", description="MQTT Broker filters anomalies and batches high-throughput packets.", order=2, focus_node_ids=["n_gateway"]),
            GeneratedStage(id="s3", title="Stream Transformation", description="Real-time aggregation and anomaly classification.", order=3, focus_node_ids=["n_processor"]),
            GeneratedStage(id="s4", title="Persistent Storage", description="High-velocity write to clustered time-series database.", order=4, focus_node_ids=["n_database"]),
        ]
    elif "auth" in prompt_lower or "login" in prompt_lower or "security" in prompt_lower:
        title = "Zero-Trust Identity & Token Verification Pipeline"
        description = "Multi-factor authentication gateway with asymmetric token verification and session encryption."
        nodes = [
            GeneratedNode(id="n_client", label="Client Browser", type="client", position=[-12.0, 0.0, 0.0], color="#C9D6E3"),
            GeneratedNode(id="n_waf", label="Edge Security WAF", type="service", position=[-5.0, 2.0, -6.0], color="#B55239"),
            GeneratedNode(id="n_auth", label="OAuth / JWT Issuer", type="auth", position=[3.0, 0.0, -14.0], color="#A67C3D"),
            GeneratedNode(id="n_vault", label="Key Vault & Redis", type="database", position=[10.0, -2.0, -22.0], color="#4CB8C4"),
        ]
        edges = [
            GeneratedEdge(from_node="n_client", to_node="n_waf", label="TLS Handshake", animated=True),
            GeneratedEdge(from_node="n_waf", to_node="n_auth", label="Sanitized Payload", animated=True),
            GeneratedEdge(from_node="n_auth", to_node="n_vault", label="Key Rotation & Session", animated=True),
        ]
        stages = [
            GeneratedStage(id="s1", title="Client Challenge", description="User submits credentials over encrypted transport.", order=1, focus_node_ids=["n_client"]),
            GeneratedStage(id="s2", title="Threat Mitigation", description="WAF verifies rate limits, bot signals, and header integrity.", order=2, focus_node_ids=["n_waf"]),
            GeneratedStage(id="s3", title="Token Cryptography", description="Auth service signs scoped JWT token with RS256 private key.", order=3, focus_node_ids=["n_auth"]),
            GeneratedStage(id="s4", title="Session Pinning", description="Refresh token pinned in Redis cache with TTL.", order=4, focus_node_ids=["n_vault"]),
        ]
    else:
        title = f"Architecture Flow: {prompt[:40].strip()}"
        description = f"3D Spatial Pipeline generated for prompt: {prompt}"
        nodes = [
            GeneratedNode(id="n_ingest", label="Ingress Gateway", type="client", position=[-10.0, 1.0, 0.0], color="#4CB8C4"),
            GeneratedNode(id="n_engine", label="Processing Core", type="service", position=[0.0, 3.0, -10.0], color="#A67C3D"),
            GeneratedNode(id="n_storage", label="Persistent Lake", type="database", position=[10.0, -1.0, -20.0], color="#6E8B5C"),
        ]
        edges = [
            GeneratedEdge(from_node="n_ingest", to_node="n_engine", label="Stream Ingest", animated=True),
            GeneratedEdge(from_node="n_engine", to_node="n_storage", label="State Commit", animated=True),
        ]
        stages = [
            GeneratedStage(id="s1", title="Ingress Phase", description="Receiving high-velocity payload from upstream clients.", order=1, focus_node_ids=["n_ingest"]),
            GeneratedStage(id="s2", title="Core Computation", description="Executing business logic and state machine transitions.", order=2, focus_node_ids=["n_engine"]),
            GeneratedStage(id="s3", title="Storage Finality", description="Writing immutable transaction records to cluster.", order=3, focus_node_ids=["n_storage"]),
        ]

    return GeneratedSceneConfig(
        title=title,
        description=description,
        nodes=nodes,
        edges=edges,
        stages=stages,
    )


async def generate_scene_from_prompt_gemini(prompt: str) -> GeneratedSceneConfig:
    """Calls Gemini REST API or falls back gracefully to deterministic synthesis."""
    api_key = getattr(settings, "GEMINI_API_KEY", "") or ""

    if not api_key:
        logger.info("No GEMINI_API_KEY provided; utilizing deterministic architectural generator.")
        return generate_fallback_scene_config(prompt)

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
        payload = {
            "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [
                {"parts": [{"text": f"Generate a 3D schematic scene diagram for: {prompt}"}]}
            ],
            "generationConfig": {
                "response_mime_type": "application/json",
                "temperature": 0.2,
            },
        }

        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        with urllib.request.urlopen(req, timeout=12) as response:
            res_data = json.loads(response.read().decode("utf-8"))
            candidate = res_data["candidates"][0]["content"]["parts"][0]["text"]
            cleaned_json = candidate.strip()
            if cleaned_json.startswith("```"):
                cleaned_json = cleaned_json.split("\n", 1)[1]
                cleaned_json = cleaned_json.rsplit("```", 1)[0].strip()

            parsed = json.loads(cleaned_json)
            return GeneratedSceneConfig.model_validate(parsed)

    except Exception as exc:
        logger.warning("Gemini API call failed (%s); falling back to heuristic generator.", exc)
        return generate_fallback_scene_config(prompt)
