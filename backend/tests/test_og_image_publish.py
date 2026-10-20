"""Tests for Open Graph preview image generation and publish hook."""
import pytest
from httpx import AsyncClient
from app.services.og_image import generate_og_image_png


def test_og_image_png_direct_generation():
    """Verify PNG bytes, header, and rendering of blueprint scene."""
    scene_data = {
        "title": "Cloud Distributed Ingress",
        "stages": [
            {"title": "Edge Gateway", "description": "Cloudflare Anycast routing"},
            {"title": "Kubernetes Mesh", "description": "Envoy sidecar service mesh"},
        ],
        "nodes": [
            {"id": "n1", "label": "Edge"},
            {"id": "n2", "label": "K8s"},
        ]
    }
    png_bytes = generate_og_image_png(scene_data, "scene-test-123")
    assert isinstance(png_bytes, bytes)
    assert png_bytes.startswith(b"\x89PNG\r\n\x1a\n")
    assert len(png_bytes) > 5000  # Non-trivial image payload


@pytest.mark.asyncio
async def test_publish_scene_auto_generates_og_image(client: AsyncClient):
    """Publishing a valid scene automatically generates an OG preview and sets og_image_url."""
    # 1. Register user
    reg = await client.post("/api/v1/auth/register", json={
        "email": "publisher@schematic.io",
        "password": "password123",
        "name": "Publisher"
    })
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create project
    proj = await client.post("/api/v1/projects", json={"name": "Production Blueprint"}, headers=headers)
    proj_id = proj.json()["id"]

    # 3. Create scene with valid publish checklist configuration (>=2 stages, titles, descs)
    scene_cfg = {
        "title": "High-Throughput Kafka Cluster",
        "stages": [
            {"title": "Ingress Gateway", "description": "Validates mutual TLS and throttles incoming traffic bursts."},
            {"title": "Partitioned Broker", "description": "Stores distributed commit logs across three availability zones."},
        ],
        "nodes": [
            {"id": "gw", "label": "API Gateway", "type": "gateway"},
            {"id": "broker", "label": "Kafka Broker", "type": "service"},
        ]
    }
    create_scene_resp = await client.post(
        f"/api/v1/projects/{proj_id}/scenes",
        json={"template_type": "event_driven_pipeline", "config_json": scene_cfg},
        headers=headers
    )
    assert create_scene_resp.status_code == 201
    scene_id = create_scene_resp.json()["id"]

    # 4. Publish the scene
    publish_resp = await client.post(f"/api/v1/scenes/{scene_id}/publish", headers=headers)
    assert publish_resp.status_code == 200
    pub_data = publish_resp.json()
    assert pub_data["status"] == "published"
    assert pub_data["share_slug"] is not None
    assert pub_data["og_image_url"] is not None
    assert f"og_{scene_id}.png" in pub_data["og_image_url"]

    # 5. Publicly access the OG image without authentication
    og_url = pub_data["og_image_url"]
    img_resp = await client.get(og_url)
    assert img_resp.status_code == 200
    assert img_resp.headers["content-type"] == "image/png"
    assert img_resp.content.startswith(b"\x89PNG\r\n\x1a\n")
