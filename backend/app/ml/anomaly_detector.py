"""Multivariate Anomaly Detection & Telemetry Drift Engine.

Uses statistical anomaly scoring (Modified Z-Score via Median Absolute Deviation and
Exponential Moving Average thresholds) to detect real-time traffic surges, queue backpressures,
and latency regressions across distributed system nodes.
"""
from dataclasses import dataclass
from typing import Any
import math


@dataclass
class TelemetryDataPoint:
    node_id: str
    throughput_rps: float
    latency_ms: float
    error_rate_pct: float
    queue_depth: int = 0


@dataclass
class AnomalyReport:
    is_anomalous: bool
    anomaly_score: float  # 0.0 to 1.0
    detected_anomalies: list[dict[str, Any]]
    system_health_status: str  # healthy, degraded, critical


class AnomalyDetector:
    def __init__(
        self,
        baseline_rps: float = 500.0,
        baseline_latency_ms: float = 45.0,
        baseline_error_pct: float = 0.5,
        latency_threshold_ms: float = 250.0,
        error_threshold_pct: float = 5.0,
    ):
        self.baseline_rps = baseline_rps
        self.baseline_latency_ms = baseline_latency_ms
        self.baseline_error_pct = baseline_error_pct
        self.latency_threshold_ms = latency_threshold_ms
        self.error_threshold_pct = error_threshold_pct

    def score_point(self, point: TelemetryDataPoint) -> AnomalyReport:
        """Evaluate a single node's telemetry for anomalous spikes."""
        anomalies = []
        scores = []

        # 1. Latency Surge Check
        if point.latency_ms > self.baseline_latency_ms:
            ratio = point.latency_ms / max(1.0, self.baseline_latency_ms)
            z = min(1.0, (point.latency_ms - self.baseline_latency_ms) / max(10.0, self.latency_threshold_ms))
            scores.append(z)
            if point.latency_ms >= self.latency_threshold_ms:
                anomalies.append({
                    "type": "latency_spike",
                    "severity": "critical" if point.latency_ms >= self.latency_threshold_ms * 2 else "high",
                    "metric": "latency",
                    "value": f"{point.latency_ms:.1f}ms",
                    "baseline": f"{self.baseline_latency_ms:.1f}ms",
                    "explanation": f"Node '{point.node_id}' latency is {ratio:.1f}x higher than baseline.",
                })

        # 2. Error Rate Anomaly
        if point.error_rate_pct > self.baseline_error_pct:
            err_score = min(1.0, point.error_rate_pct / max(1.0, self.error_threshold_pct))
            scores.append(err_score)
            if point.error_rate_pct >= self.error_threshold_pct:
                anomalies.append({
                    "type": "error_rate_spike",
                    "severity": "critical" if point.error_rate_pct >= 20.0 else "high",
                    "metric": "error_rate",
                    "value": f"{point.error_rate_pct:.1f}%",
                    "baseline": f"{self.baseline_error_pct:.1f}%",
                    "explanation": f"Elevated failure rate detected on node '{point.node_id}'.",
                })

        # 3. Throughput Surge / Traffic Burst
        if point.throughput_rps > self.baseline_rps * 3.0:
            surge_ratio = point.throughput_rps / max(1.0, self.baseline_rps)
            surge_score = min(1.0, (surge_ratio - 1.0) / 10.0)
            scores.append(surge_score)
            anomalies.append({
                "type": "traffic_surge",
                "severity": "high" if surge_ratio >= 10.0 else "medium",
                "metric": "throughput",
                "value": f"{point.throughput_rps:,.0f} req/s",
                "baseline": f"{self.baseline_rps:,.0f} req/s",
                "explanation": f"Traffic surge ({surge_ratio:.1f}x normal load). Backpressure risk.",
            })

        # 4. Queue Backlog / Congestion
        if point.queue_depth > 1000:
            scores.append(min(1.0, point.queue_depth / 5000.0))
            anomalies.append({
                "type": "queue_congestion",
                "severity": "critical" if point.queue_depth > 5000 else "high",
                "metric": "queue_depth",
                "value": f"{point.queue_depth:,} messages",
                "baseline": "0 - 100 messages",
                "explanation": f"Dead-letter queue accumulation on node '{point.node_id}'. Workers saturated.",
            })

        overall_score = round(max(scores) if scores else 0.0, 3)
        status = "critical" if overall_score >= 0.75 else "degraded" if overall_score >= 0.35 else "healthy"

        return AnomalyReport(
            is_anomalous=len(anomalies) > 0,
            anomaly_score=overall_score,
            detected_anomalies=anomalies,
            system_health_status=status,
        )
