"""Training pipeline for Schematic Failure-Critical Node Classifier.

Trains a Gradient-Boosted Decision Tree (GBDT) on architecture graphs to predict
failure-critical components based on topological features.

Ground-truth labels are generated through dynamic failure propagation simulation
(removing the node, performing BFS reachability, and computing downstream blast radius
and critical-path throughput loss) rather than hand-crafted feature threshold rules.
"""
from datetime import datetime, timezone
import json
import logging
from pathlib import Path
import random
from typing import Any, Tuple

import joblib
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

logger = logging.getLogger(__name__)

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

MODEL_VERSION = "1.1.0"
LABELLING_RULE = (
    "is_critical = 1 if (measured_unreachable_ratio >= 0.25 or measured_throughput_loss >= 0.35) else 0 "
    "measured via dynamic failure propagation simulation (BFS reachability & critical-path flow loss under replica failover)"
)


def compute_betweenness_centrality(n_nodes: int, adj: dict[int, list[int]]) -> dict[int, float]:
    """Brandes algorithm for shortest-path betweenness centrality on directed graphs."""
    cb = {i: 0.0 for i in range(n_nodes)}
    for s in range(n_nodes):
        stack: list[int] = []
        predecessors: dict[int, list[int]] = {w: [] for w in range(n_nodes)}
        sigma = {w: 0 for w in range(n_nodes)}
        sigma[s] = 1
        dist = {w: -1 for w in range(n_nodes)}
        dist[s] = 0
        queue = [s]

        while queue:
            v = queue.pop(0)
            stack.append(v)
            for w in adj.get(v, []):
                if dist[w] < 0:
                    queue.append(w)
                    dist[w] = dist[v] + 1
                if dist[w] == dist[v] + 1:
                    sigma[w] += sigma[v]
                    predecessors[w].append(v)

        delta = {w: 0.0 for w in range(n_nodes)}
        while stack:
            w = stack.pop()
            for v in predecessors[w]:
                if sigma[w] > 0:
                    delta[v] += (sigma[v] / sigma[w]) * (1.0 + delta[w])
            if w != s:
                cb[w] += delta[w]

    scale = (n_nodes - 1) * (n_nodes - 2) if n_nodes > 2 else 1.0
    return {i: round(cb[i] / max(1.0, float(scale)), 4) for i in range(n_nodes)}


def compute_pagerank(n_nodes: int, adj: dict[int, list[int]], damping: float = 0.85, max_iter: int = 50) -> dict[int, float]:
    """Iterative PageRank scores normalized to max score 1.0."""
    if n_nodes == 0:
        return {}
    rev_adj: dict[int, list[int]] = {i: [] for i in range(n_nodes)}
    for u in adj:
        for v in adj[u]:
            rev_adj[v].append(u)

    scores = {i: 1.0 / n_nodes for i in range(n_nodes)}
    for _ in range(max_iter):
        new_scores = {}
        dangling_sum = sum(scores[i] for i in range(n_nodes) if len(adj.get(i, [])) == 0)
        for i in range(n_nodes):
            rank_sum = sum(scores[u] / len(adj[u]) for u in rev_adj[i] if len(adj[u]) > 0)
            new_scores[i] = (1.0 - damping) / n_nodes + damping * (rank_sum + dangling_sum / n_nodes)
        diff = sum(abs(new_scores[i] - scores[i]) for i in range(n_nodes))
        scores = new_scores
        if diff < 1e-5:
            break

    max_s = max(scores.values()) if scores else 1.0
    return {i: round(v / max_s, 4) for i, v in scores.items()}


def bfs_reachable(sources: list[int], adj: dict[int, list[int]], excluded: set[int] | None = None) -> set[int]:
    """Find all reachable nodes from a set of sources via BFS, excluding given nodes."""
    if excluded is None:
        excluded = set()
    visited: set[int] = set()
    queue = [s for s in sources if s not in excluded]
    for s in queue:
        visited.add(s)

    while queue:
        curr = queue.pop(0)
        for nxt in adj.get(curr, []):
            if nxt not in visited and nxt not in excluded:
                visited.add(nxt)
                queue.append(nxt)
    return visited


def count_connected_pairs(
    sources: list[int],
    sinks: list[int],
    adj: dict[int, list[int]],
    excluded: set[int] | None = None,
) -> int:
    """Count operable source-to-sink flow paths in the dependency graph."""
    if excluded is None:
        excluded = set()
    valid_sources = [s for s in sources if s not in excluded]
    valid_sinks = set(s for s in sinks if s not in excluded)
    connected = 0
    for s in valid_sources:
        reachable = bfs_reachable([s], adj, excluded)
        for t in valid_sinks:
            if t in reachable:
                connected += 1
    return connected


def generate_topology_instance(topo_type: int) -> Tuple[int, dict[int, list[int]], list[int], list[int], dict[int, dict[str, Any]]]:
    """Generate a graph instance from one of the 8 supported product topology templates:
    0: linear pipeline
    1: hub-and-spoke
    2: warehouse grid
    3: branching
    4: event-driven mesh
    5: CQRS & event sourcing
    6: microservices DAG
    7: serverless edge / public ingress
    """
    if topo_type == 0:  # linear pipeline
        n = random.randint(4, 9)
        adj = {i: [i + 1] for i in range(n - 1)}
        adj[n - 1] = []
        for i in range(n - 2):
            if random.random() < 0.25:
                adj[i].append(i + 2)
        ingresses = [0]
        sinks = [n - 1]

    elif topo_type == 1:  # hub and spoke
        k = random.randint(4, 8)
        n = k + 1
        adj = {i: [] for i in range(n)}
        mid = k // 2
        for i in range(1, mid + 1):
            adj[i].append(0)
        for i in range(mid + 1, n):
            adj[0].append(i)
        if random.random() < 0.3:
            adj[1].append(n - 1)
        ingresses = list(range(1, mid + 1))
        sinks = list(range(mid + 1, n))

    elif topo_type == 2:  # warehouse grid
        r = random.randint(2, 4)
        c = random.randint(3, 4)
        n = r * c
        adj = {i: [] for i in range(n)}
        for row in range(r):
            for col in range(c):
                idx = row * c + col
                if col + 1 < c:
                    adj[idx].append(row * c + (col + 1))
                if row + 1 < r:
                    adj[idx].append((row + 1) * c + col)
                if col + 1 < c and row + 1 < r and random.random() < 0.2:
                    adj[idx].append((row + 1) * c + (col + 1))
        ingresses = [0]
        sinks = [n - 1]

    elif topo_type == 3:  # branching
        n_branches = random.randint(2, 4)
        depth = random.randint(2, 3)
        adj = {0: []}
        curr_id = 1
        branch_sinks = []
        for _ in range(n_branches):
            prev = 0
            for _ in range(depth):
                adj[curr_id] = []
                adj[prev].append(curr_id)
                prev = curr_id
                curr_id += 1
            branch_sinks.append(prev)
        if random.random() < 0.6:
            adj[curr_id] = []
            for bs in branch_sinks:
                adj[bs].append(curr_id)
            sinks = [curr_id]
            n = curr_id + 1
        else:
            sinks = branch_sinks
            n = curr_id
        ingresses = [0]

    elif topo_type == 4:  # event-driven mesh
        n_producers = random.randint(1, 3)
        n_brokers = random.randint(1, 2)
        n_consumers = random.randint(2, 4)
        n_dbs = random.randint(1, 2)
        n = n_producers + n_brokers + n_consumers + n_dbs
        adj = {i: [] for i in range(n)}
        producers = list(range(0, n_producers))
        brokers = list(range(n_producers, n_producers + n_brokers))
        consumers = list(range(n_producers + n_brokers, n_producers + n_brokers + n_consumers))
        dbs = list(range(n_producers + n_brokers + n_consumers, n))
        for p in producers:
            for b in brokers:
                adj[p].append(b)
        for b in brokers:
            for c in consumers:
                adj[b].append(c)
        for c in consumers:
            for d in dbs:
                adj[c].append(d)
        if random.random() < 0.25:
            adj[producers[0]].append(consumers[0])
        ingresses = producers
        sinks = dbs

    elif topo_type == 5:  # CQRS & event sourcing
        n = 7
        adj = {i: [] for i in range(n)}
        adj[0] = [1, 5]
        adj[1] = [2]
        adj[2] = [3]
        adj[3] = [4]
        adj[5] = [6, 4]
        adj[6] = [4]
        if random.random() < 0.4:
            adj[0].append(6)
        ingresses = [0]
        sinks = [2, 4]

    elif topo_type == 6:  # microservices DAG
        n = random.randint(7, 10)
        adj = {i: [] for i in range(n)}
        adj[0] = [1, 2]
        adj[1] = [3, 4]
        adj[2] = [4, 5]
        adj[3] = [6]
        adj[4] = [6]
        adj[5] = [6]
        if n > 7:
            for extra in range(7, n):
                adj[extra - 1].append(extra)
            sinks = [n - 1]
        else:
            sinks = [6]
        ingresses = [0]

    else:  # serverless edge / public ingress
        workers = random.randint(3, 5)
        n = workers + 4
        adj = {i: [] for i in range(n)}
        gateway_idx = workers + 1
        kv_idx = workers + 2
        db_idx = workers + 3
        adj[0] = list(range(1, workers + 1))
        for w in range(1, workers + 1):
            adj[w] = [gateway_idx]
            if random.random() < 0.3:
                adj[w].append(kv_idx)
        adj[gateway_idx] = [kv_idx, db_idx]
        adj[kv_idx] = [db_idx]
        adj[db_idx] = []
        ingresses = [0]
        sinks = [db_idx]

    node_info = {}
    for i in range(n):
        is_pub = 1.0 if i in ingresses else 0.0
        redundancy = random.choices([1, 2, 3, 4], weights=[0.55, 0.25, 0.15, 0.05])[0]
        has_auth = 0.0 if (is_pub and random.random() < 0.25) else (1.0 if random.random() < 0.9 else 0.0)
        node_info[i] = {
            "redundancy": redundancy,
            "is_public": is_pub,
            "has_auth": has_auth,
        }

    return n, adj, ingresses, sinks, node_info


def generate_measured_architecture_dataset(
    num_topologies: int = 350,
    random_seed: int = 42,
) -> Tuple[np.ndarray, np.ndarray]:
    """Generate training dataset across all 8 supported topologies.
    Labels are derived strictly from simulated failure propagation:
    removing the node, performing BFS reachability, and computing downstream
    unreachable fraction and critical-path throughput loss under replica failover.
    """
    random.seed(random_seed)
    np.random.seed(random_seed)
    X = []
    y = []

    for _ in range(num_topologies):
        topo_type = random.randint(0, 7)
        n_nodes, adj, ingresses, sinks, node_info = generate_topology_instance(topo_type)

        bw = compute_betweenness_centrality(n_nodes, adj)
        pr = compute_pagerank(n_nodes, adj)

        r_intact = bfs_reachable(ingresses, adj)
        p_intact = count_connected_pairs(ingresses, sinks, adj)

        rev_adj: dict[int, list[int]] = {i: [] for i in range(n_nodes)}
        for u in adj:
            for v in adj[u]:
                rev_adj[v].append(u)

        for v in range(n_nodes):
            in_deg = len(rev_adj[v])
            out_deg = len(adj.get(v, []))
            betweenness = bw[v]
            pagerank = pr[v]
            redundancy = node_info[v]["redundancy"]
            is_public = node_info[v]["is_public"]
            has_auth = node_info[v]["has_auth"]

            # Topological reachability feature as calculated in TopologyGraphAnalyzer
            visited_blast = set()
            q_blast = list(adj.get(v, []))
            while q_blast:
                curr_b = q_blast.pop(0)
                if curr_b not in visited_blast:
                    visited_blast.add(curr_b)
                    q_blast.extend(adj.get(curr_b, []))
            blast_radius_pct = (len(visited_blast) / max(1, n_nodes - 1)) * 100.0

            # Dynamic failure propagation simulation (remove node instance v)
            excluded = {v}
            surviving_ingresses = [s for s in ingresses if s != v]
            if not surviving_ingresses:
                raw_unreachable = 1.0
                raw_throughput_loss = 1.0
            else:
                r_degraded = bfs_reachable(surviving_ingresses, adj, excluded)
                p_degraded = count_connected_pairs(ingresses, sinks, adj, excluded)

                downstream_unreachable = (r_intact - {v}) - r_degraded
                denom = len(r_intact - {v})
                raw_unreachable = len(downstream_unreachable) / max(1, denom) if denom > 0 else 0.0
                raw_throughput_loss = (p_intact - p_degraded) / max(1, p_intact) if p_intact > 0 else 0.0

            # In distributed systems, multi-replica clusters (redundancy >= 2) absorb single-node failure:
            # failover replicas preserve connectivity (0 unreachable downstream), and capacity loss is fractional.
            if redundancy > 1:
                measured_unreachable = 0.0
                measured_throughput_loss = raw_throughput_loss / float(redundancy)
            else:
                measured_unreachable = raw_unreachable
                measured_throughput_loss = raw_throughput_loss

            # Ground truth label: measured blast radius & throughput loss threshold
            is_critical = 1 if (measured_unreachable >= 0.25 or measured_throughput_loss >= 0.35) else 0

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


def generate_synthetic_architecture_dataset(num_samples: int = 1500, random_seed: int = 42):
    """Backwards-compatible wrapper that invokes the measured simulation pipeline."""
    num_topologies = max(100, num_samples // 7)
    return generate_measured_architecture_dataset(num_topologies=num_topologies, random_seed=random_seed)


def train_and_save_model(output_dir: Path | str | None = None) -> dict:
    """Train GradientBoostingClassifier on measured blast-radius simulation data,
    evaluates on a held-out test split, and writes model artifact + metadata.
    """
    if output_dir is None:
        output_dir = Path(__file__).resolve().parent / "models"
    else:
        output_dir = Path(output_dir)

    output_dir.mkdir(parents=True, exist_ok=True)
    model_path = output_dir / "failure_critical_model.joblib"
    metadata_path = output_dir / "model_metadata.json"

    X, y = generate_measured_architecture_dataset(num_topologies=350, random_seed=42)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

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
    cm = confusion_matrix(y_test, y_pred).tolist()

    joblib.dump(clf, model_path)

    metadata = {
        "model_type": "GradientBoostingClassifier",
        "version": MODEL_VERSION,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "library": "scikit-learn",
        "feature_names": FEATURE_NAMES,
        "n_samples": len(X),
        "test_size": len(y_test),
        "labelling_rule": LABELLING_RULE,
        "metrics": {
            "accuracy": round(accuracy, 4),
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1_score": round(f1, 4),
        },
        "confusion_matrix": cm,
        "target": "is_failure_critical",
        "description": (
            "Predicts whether an architecture node is failure-critical based on topological graph features, "
            "trained against measured blast-radius and throughput-loss simulation ground truth."
        ),
    }

    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return metadata


if __name__ == "__main__":
    meta = train_and_save_model()
    print("Model successfully trained and saved!")
    print(json.dumps(meta, indent=2))
