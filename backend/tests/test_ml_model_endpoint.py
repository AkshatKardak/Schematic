"""Tests for GET /ml/model and model versioning endpoints."""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_get_ml_model_metadata_root(client: AsyncClient):
    """Verify GET /ml/model returns model version, training timestamp, and metrics from model_metadata.json."""
    res = await client.get("/ml/model")
    assert res.status_code == 200
    data = res.json()

    assert data["version"] == "1.1.0"
    assert "trained_at" in data
    assert data["model_type"] == "GradientBoostingClassifier"
    assert "metrics" in data
    assert "accuracy" in data["metrics"]
    assert "f1_score" in data["metrics"]
    assert "precision" in data["metrics"]
    assert "recall" in data["metrics"]
    assert "confusion_matrix" in data
    assert data["confusion_matrix"] == [[396, 12], [5, 154]]
    assert data["n_samples"] == 2835


@pytest.mark.asyncio
async def test_get_ml_model_metadata_api_prefix(client: AsyncClient):
    """Verify GET /api/ml/model also serves the model metadata."""
    res = await client.get("/api/ml/model")
    assert res.status_code == 200
    data = res.json()
    assert data["version"] == "1.1.0"
    assert "metrics" in data
    assert data["metrics"]["f1_score"] == 0.9477
