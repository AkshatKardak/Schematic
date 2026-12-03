"""Tests verifying GET /ml/model is disabled by default while offline metadata remains intact."""
import pytest
from httpx import AsyncClient
from app.ml.classifier import get_model_metadata


@pytest.mark.asyncio
async def test_get_ml_model_endpoint_disabled_by_default(client: AsyncClient):
    """Verify deprecated GET /ml/model and /api/ml/model are not exposed in active runtime."""
    res_root = await client.get("/ml/model")
    assert res_root.status_code == 404

    res_api = await client.get("/api/ml/model")
    assert res_api.status_code == 404


def test_offline_ml_metadata_remains_accessible_for_audit():
    """Verify offline model_metadata.json helper stays readable for offline training verification."""
    data = get_model_metadata()
    assert data["version"] == "1.1.0"
    assert data["model_type"] == "GradientBoostingClassifier"
    assert data["n_samples"] == 2835
    assert data["confusion_matrix"] == [[396, 12], [5, 154]]
