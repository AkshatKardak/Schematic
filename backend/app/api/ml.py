"""Machine Learning model metadata and inference endpoints."""
from typing import Any
from fastapi import APIRouter
from app.ml.classifier import get_model_metadata, get_model_version

router = APIRouter()


@router.get("/model", tags=["ml"])
async def get_model_info() -> dict[str, Any]:
    """
    Expose model version, training timestamp, and evaluation metrics from model_metadata.json.
    """
    metadata = get_model_metadata()
    return {
        "model_version": metadata.get("version", "1.1.0"),
        "version": metadata.get("version", "1.1.0"),
        "model_type": metadata.get("model_type", "GradientBoostingClassifier"),
        "trained_at": metadata.get("trained_at"),
        "training_timestamp": metadata.get("trained_at"),
        "metrics": metadata.get("metrics", {}),
        "confusion_matrix": metadata.get("confusion_matrix", []),
        "n_samples": metadata.get("n_samples"),
        "test_size": metadata.get("test_size"),
        "labelling_rule": metadata.get("labelling_rule"),
        "feature_names": metadata.get("feature_names", []),
        "description": metadata.get("description"),
    }
