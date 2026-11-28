"""Tests for honest export generation and failure handling."""
import sys
import pytest
from httpx import AsyncClient
from app.services.pdf_export import generate_scene_pdf
from app.services.pptx_export import generate_scene_pptx


def test_generate_pdf_success():
    """generate_scene_pdf({}) with reportlab importable returns bytes starting b'%PDF-'."""
    pytest.importorskip("reportlab")
    res = generate_scene_pdf({})
    assert isinstance(res, bytes)
    assert res.startswith(b"%PDF-")


def test_generate_pdf_missing_dependency(monkeypatch):
    """Monkeypatch sys.modules['reportlab'] = None and assert RuntimeError is raised, not a byte string."""
    monkeypatch.setitem(sys.modules, "reportlab", None)
    monkeypatch.setitem(sys.modules, "reportlab.lib.pagesizes", None)
    with pytest.raises(RuntimeError) as exc_info:
        generate_scene_pdf({})
    assert "PDF export requires reportlab" in str(exc_info.value)


def test_generate_pptx_success():
    """generate_scene_pptx({}) with python-pptx importable returns bytes starting b'PK'."""
    pytest.importorskip("pptx")
    res = generate_scene_pptx({})
    assert isinstance(res, bytes)
    assert res.startswith(b"PK")


def test_generate_pptx_missing_dependency(monkeypatch):
    """Monkeypatch sys.modules['pptx'] = None and assert RuntimeError is raised, not a byte string."""
    monkeypatch.setitem(sys.modules, "pptx", None)
    with pytest.raises(RuntimeError) as exc_info:
        generate_scene_pptx({})
    assert "PowerPoint export requires python-pptx" in str(exc_info.value)


@pytest.mark.asyncio
async def test_export_endpoint_runtime_error_returns_501(client: AsyncClient, monkeypatch):
    """POST /api/v1/scenes/.../export with the service patched to raise RuntimeError returns 501."""
    # Register user & create project & scene
    resp = await client.post(
        "/api/v1/auth/register",
        json={"email": "export_honesty@schematic.io", "password": "password123", "name": "Honesty User"},
    )
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post(
        "/api/v1/projects",
        json={"name": "Honesty Project"},
        headers=headers,
    )
    proj_id = proj.json()["id"]

    scene = await client.post(
        f"/api/v1/projects/{proj_id}/scenes",
        json={
            "template_type": "linear_pipeline",
            "config_json": {"title": "Test Scene", "stages": []},
        },
        headers=headers,
    )
    scene_id = scene.json()["id"]

    def mock_raise(*args, **kwargs):
        raise RuntimeError("reportlab missing or corrupted")

    monkeypatch.setattr("app.api.export.generate_scene_pdf", mock_raise)

    export_resp = await client.post(
        f"/api/v1/scenes/{scene_id}/export",
        json={"format": "pdf"},
        headers=headers,
    )
    assert export_resp.status_code == 501
    assert "Export engine unavailable: reportlab missing or corrupted" in export_resp.json()["detail"]
