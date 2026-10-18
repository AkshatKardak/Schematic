"""Training pipeline for Schematic Failure-Critical Node Classifier.

Trains a Gradient-Boosted Decision Tree (GBDT) on architecture graphs to predict
failure-critical components based on topological centrality, blast radius, redundancy,
and security trust-boundary attributes.
"""
import os
import json
import random
from pathlib import Path
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_score, recall_score, f1_score, accuracy_score
import joblib

FEATURE_NAMES = [
    "in_degree",
    "out_degree",
    "betweenness",
    "pagerank",
    "redundancy",
    "is_public",
    "has_auth",
    "blast_radius_pct",
]


def generate_synthetic_architecture_dataset(num_samples: int = 1200, random_seed: int = 42):
    random.seed(random_seed)
    np.random.seed(random_seed)

    X = []
    y = []

    for _ in range(num_samples):
        # Topology types: 0=linear chain, 1=hub-and-spoke gateway, 2=distributed mesh, 3=public web direct to DB
        topo_type = random.choice([0, 1, 2, 3])

        if topo_type == 0:
            # Linear chain middle node (SPOF)
            in_deg = random.randint(1, 2)
            out_deg = random.randint(1, 2)
            betweenness = random.uniform(0.4, 0.95)
            pagerank = random.uniform(0.5, 0.9)
            redundancy = random.choice([1, 1, 1, 2])
            is_public = 0.0
            has_auth = 1.0
            blast_radius_pct = random.uniform(40.0, 85.0)
            is_critical = 1 if (redundancy == 1 and betweenness > 0.45) else 0

        elif topo_type == 1:
            # High fan-out gateway / ingress
            in_deg = random.randint(1, 4)
            out_deg = random.randint(4, 15)
            betweenness = random.uniform(0.5, 0.98)
            pagerank = random.uniform(0.6, 1.0)
            redundancy = random.choice([1, 2, 3])
            is_public = 1.0
            has_auth = random.choice([0.0, 1.0])
            blast_radius_pct = random.uniform(60.0, 95.0)
            is_critical = 1 if (redundancy == 1 or has_auth == 0.0) else 0

        elif topo_type == 2:
            # Well-distributed microservice mesh with clustering
            in_deg = random.randint(2, 6)
            out_deg = random.randint(2, 6)
            betweenness = random.uniform(0.05, 0.3)
            pagerank = random.uniform(0.2, 0.5)
            redundancy = random.choice([2, 3, 4])
            is_public = 0.0
            has_auth = 1.0
            blast_radius_pct = random.uniform(10.0, 30.0)
            is_critical = 0

        else:
            # Insecure public ingress directly to database
            in_deg = random.randint(0, 1)
            out_deg = random.randint(1, 3)
            betweenness = random.uniform(0.1, 0.6)
            pagerank = random.uniform(0.3, 0.7)
            redundancy = random.choice([1, 2])
            is_public = 1.0
            has_auth = 0.0
            blast_radius_pct = random.uniform(35.0, 75.0)
            is_critical = 1  # Unauthenticated public boundary is critical

        features = [
            float(in_deg),
            float(out_deg),
            float(betweenness),
            float(pagerank),
            float(redundancy),
            float(is_public),
            float(has_auth),
            float(blast_radius_pct),
        ]
        X.append(features)
        y.append(is_critical)

    return np.array(X), np.array(y)


def train_and_save_model(output_dir: Path | str | None = None) -> dict:
    if output_dir is None:
        output_dir = Path(__file__).resolve().parent / "models"
    else:
        output_dir = Path(output_dir)

    output_dir.mkdir(parents=True, exist_ok=True)
    model_path = output_dir / "failure_critical_model.joblib"
    metadata_path = output_dir / "model_metadata.json"

    X, y = generate_synthetic_architecture_dataset(num_samples=1500)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    clf = GradientBoostingClassifier(
        n_estimators=100,
        learning_rate=0.1,
        max_depth=3,
        random_state=42,
    )
    clf.fit(X_train, y_train)

    y_pred = clf.predict(X_test)

    precision = float(precision_score(y_test, y_pred, zero_division=0))
    recall = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))
    accuracy = float(accuracy_score(y_test, y_pred))

    joblib.dump(clf, model_path)

    metadata = {
        "model_type": "GradientBoostingClassifier",
        "library": "scikit-learn",
        "feature_names": FEATURE_NAMES,
        "n_samples": len(X),
        "test_size": len(y_test),
        "metrics": {
            "accuracy": round(accuracy, 4),
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1_score": round(f1, 4),
        },
        "target": "is_failure_critical",
        "description": "Predicts whether an architecture node is a high-risk single point of failure based on topological graph features.",
    }

    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return metadata


if __name__ == "__main__":
    meta = train_and_save_model()
    print("Model successfully trained and saved!")
    print(json.dumps(meta, indent=2))
