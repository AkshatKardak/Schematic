"""Graph Intelligence & Topological Analysis Engine.

Performs graph-theoretic and topological analysis on architecture schematics:
1. Iterative PageRank Node Centrality (critical backbone nodes)
2. Betweenness Centrality (bottleneck nodes & traffic choke points)
3. Single Point of Failure (SPOF) via Articulation Point Analysis
4. Circular Dependency & Distributed Deadlock Detection
5. Security Trust Boundary & Direct-Access Violation Auditing
6. Cascading Failure Blast-Radius Modeling
"""
from dataclasses import dataclass, field
from typing import Any


@dataclass
class ArchitectureNode:
    id: str
    title: str
    role: str = "service"  # ingress, service, database, queue, cache, third_party
    icon: str = "server"
    is_public: bool = False
    has_auth: bool = True
    redundancy: int = 1  # 1 = single instance, >1 = clustered/replicated
    description: str = ""


@dataclass
class ArchitectureEdge:
    source_id: str
    target_id: str
    protocol: str = "https"  # https, grpc, amqp, tcp, internal
    encrypted: bool = True
    sync: bool = True  # synchronous vs asynchronous


@dataclass
class GraphAnalysisResult:
    pagerank_scores: dict[str, float]
    bottleneck_nodes: list[dict[str, Any]]
    spof_nodes: list[dict[str, Any]]
    circular_dependencies: list[list[str]]
    security_violations: list[dict[str, Any]]
    blast_radii: dict[str, dict[str, Any]]
    reliability_score: float
    security_score: float
    scalability_score: float
    betweenness_scores: dict[str, float] = field(default_factory=dict)
    dominator_tree: dict[str, str | None] = field(default_factory=dict)
    min_cut: dict[str, Any] | None = None


def compute_betweenness_centrality(
    nodes: list[Any] | int,
    adj: dict[Any, list[Any]],
) -> dict[Any, float]:
    """Brandes algorithm for shortest-path betweenness centrality on directed graphs."""
    if isinstance(nodes, int):
        node_list: list[Any] = list(range(nodes))
    else:
        node_list = list(nodes)

    n_nodes = len(node_list)
    if n_nodes == 0:
        return {}
    if n_nodes <= 2:
        return {i: 0.0 for i in node_list}

    cb: dict[Any, float] = {i: 0.0 for i in node_list}
    for s in node_list:
        stack: list[Any] = []
        predecessors: dict[Any, list[Any]] = {w: [] for w in node_list}
        sigma = {w: 0 for w in node_list}
        sigma[s] = 1
        dist = {w: -1 for w in node_list}
        dist[s] = 0
        queue = [s]

        while queue:
            v = queue.pop(0)
            stack.append(v)
            for w in adj.get(v, []):
                if dist.get(w, -1) < 0:
                    queue.append(w)
                    dist[w] = dist[v] + 1
                if dist.get(w, -1) == dist[v] + 1:
                    sigma[w] += sigma[v]
                    predecessors[w].append(v)

        delta: dict[Any, float] = {w: 0.0 for w in node_list}
        while stack:
            w = stack.pop()
            for v in predecessors[w]:
                if sigma[w] > 0:
                    delta[v] += (sigma[v] / sigma[w]) * (1.0 + delta[w])
            if w != s:
                cb[w] += delta[w]

    scale = (n_nodes - 1) * (n_nodes - 2) if n_nodes > 2 else 1.0
    return {i: round(cb[i] / max(1.0, float(scale)), 4) for i in node_list}


class TopologyGraphAnalyzer:
    def __init__(self, nodes: list[ArchitectureNode], edges: list[ArchitectureEdge]):
        self.nodes = {n.id: n for n in nodes}
        self.edges = edges

        # Adjacency lists
        self.adj: dict[str, list[str]] = {n.id: [] for n in nodes}
        self.rev_adj: dict[str, list[str]] = {n.id: [] for n in nodes}
        self.undirected_adj: dict[str, list[str]] = {n.id: [] for n in nodes}

        for edge in edges:
            if edge.source_id in self.adj and edge.target_id in self.adj:
                self.adj[edge.source_id].append(edge.target_id)
                self.rev_adj[edge.target_id].append(edge.source_id)
                self.undirected_adj[edge.source_id].append(edge.target_id)
                self.undirected_adj[edge.target_id].append(edge.source_id)

    def compute_pagerank(self, damping: float = 0.85, max_iter: int = 100, tol: float = 1e-6) -> dict[str, float]:
        """Compute iterative PageRank centrality scores for all nodes."""
        n = len(self.nodes)
        if n == 0:
            return {}

        scores = {node_id: 1.0 / n for node_id in self.nodes}

        for _ in range(max_iter):
            new_scores = {}
            dangling_sum = sum(scores[nid] for nid, targets in self.adj.items() if len(targets) == 0)

            for node_id in self.nodes:
                rank_sum = sum(
                    scores[source_id] / len(self.adj[source_id])
                    for source_id in self.rev_adj[node_id]
                    if len(self.adj[source_id]) > 0
                )
                new_scores[node_id] = (1.0 - damping) / n + damping * (rank_sum + dangling_sum / n)

            diff = sum(abs(new_scores[nid] - scores[nid]) for nid in self.nodes)
            scores = new_scores
            if diff < tol:
                break

        # Normalize so max score is 1.0
        max_s = max(scores.values()) if scores else 1.0
        if max_s > 0:
            return {k: round(v / max_s, 4) for k, v in scores.items()}
        return scores

    def _identify_ingress_nodes(self) -> set[str]:
        """Identify entry / ingress nodes for dominator and reachability simulation."""
        ingress = {
            nid
            for nid, node in self.nodes.items()
            if node.is_public or node.role in {"ingress", "client", "gateway", "cdn", "edge", "load_balancer"}
        }
        if not ingress:
            ingress = {nid for nid in self.nodes if len(self.rev_adj.get(nid, [])) == 0}
        if not ingress and self.nodes:
            first_id = next(iter(self.nodes.keys()))
            ingress = {first_id}
        return ingress

    def _reachable_from_ingress(self, forbidden_node: str | None = None) -> set[str]:
        """BFS directed reachability starting at ingress nodes (optionally removing a single node)."""
        ingress = self._identify_ingress_nodes()
        seeds = [nid for nid in ingress if nid != forbidden_node]
        visited: set[str] = set(seeds)
        queue: list[str] = list(seeds)
        while queue:
            curr = queue.pop(0)
            for nxt in self.adj.get(curr, []):
                if nxt == forbidden_node or nxt in visited:
                    continue
                visited.add(nxt)
                queue.append(nxt)
        return visited

    def compute_dominator_tree(self) -> tuple[dict[str, str | None], dict[str, list[str]]]:
        """
        Compute exact dominator tree from virtual super-ingress root over reachable nodes.
        Returns (immediate_dominator_map, dominated_children_map).
        """
        if not self.nodes:
            return {}, {}

        VIRTUAL_ROOT = "__INGRESS_ROOT__"
        ingress = list(self._identify_ingress_nodes())

        # Compute reverse-postorder from VIRTUAL_ROOT
        visited: set[str] = set()
        postorder: list[str] = []

        def dfs_rpo(u: str) -> None:
            visited.add(u)
            neighbors = ingress if u == VIRTUAL_ROOT else self.adj.get(u, [])
            for v in neighbors:
                if v not in visited:
                    dfs_rpo(v)
            postorder.append(u)

        dfs_rpo(VIRTUAL_ROOT)
        rpo = list(reversed(postorder))
        rpo_idx = {node: i for i, node in enumerate(rpo)}

        # Map directed predecessors within reachable subgraph
        preds: dict[str, list[str]] = {n: [] for n in rpo}
        for n in rpo:
            if n == VIRTUAL_ROOT:
                continue
            if n in ingress:
                preds[n].append(VIRTUAL_ROOT)
            for p in self.rev_adj.get(n, []):
                if p in rpo_idx:
                    preds[n].append(p)

        idom: dict[str, str | None] = {n: None for n in rpo}
        idom[VIRTUAL_ROOT] = VIRTUAL_ROOT

        def intersect(b1: str, b2: str) -> str:
            f1, f2 = b1, b2
            while f1 != f2:
                while rpo_idx[f1] > rpo_idx[f2]:
                    nxt = idom[f1]
                    if nxt is None:
                        return VIRTUAL_ROOT
                    f1 = nxt
                while rpo_idx[f2] > rpo_idx[f1]:
                    nxt = idom[f2]
                    if nxt is None:
                        return VIRTUAL_ROOT
                    f2 = nxt
            return f1

        changed = True
        while changed:
            changed = False
            for node in rpo[1:]:
                valid_preds = [p for p in preds[node] if idom.get(p) is not None]
                if not valid_preds:
                    continue
                new_idom = valid_preds[0]
                for p in valid_preds[1:]:
                    new_idom = intersect(p, new_idom)
                if idom[node] != new_idom:
                    idom[node] = new_idom
                    changed = True

        clean_idom: dict[str, str | None] = {}
        dominated_children: dict[str, list[str]] = {nid: [] for nid in self.nodes}
        for node, parent in idom.items():
            if node == VIRTUAL_ROOT:
                continue
            clean_parent = None if parent == VIRTUAL_ROOT else parent
            clean_idom[node] = clean_parent
            # Collect strict dominance upward to attribute gatekeepers
            cur = clean_parent
            seen: set[str] = set()
            while cur is not None and cur not in seen:
                seen.add(cur)
                if node not in dominated_children[cur]:
                    dominated_children[cur].append(node)
                cur = None if idom.get(cur) == VIRTUAL_ROOT else idom.get(cur)

        return clean_idom, dominated_children

    def simulate_node_removals(self) -> tuple[dict[str, dict[str, Any]], dict[str, Any] | None]:
        """
        Directly remove each node v and measure disconnected downstream services from ingress,
        plus identify the single minimum vertex cut dropping the most ingress->service paths.
        """
        baseline_reachable = self._reachable_from_ingress()
        ingress_ids = self._identify_ingress_nodes()
        non_ingress_total = max(1, len(baseline_reachable - ingress_ids)) if len(self.nodes) > 1 else len(self.nodes)

        results: dict[str, dict[str, Any]] = {}
        best_cut: dict[str, Any] | None = None

        for node_id, node in self.nodes.items():
            after_reachable = self._reachable_from_ingress(forbidden_node=node_id)
            expected = baseline_reachable - {node_id}
            disconnected = [nid for nid in expected if nid not in after_reachable]
            lost_paths = len(disconnected)
            results[node_id] = {
                "disconnected_ids": disconnected,
                "disconnected_count": lost_paths,
                "total_services": len(expected),
                "non_ingress_total": non_ingress_total,
                "lost_paths_count": lost_paths + (1 if node.redundancy <= 1 and len(self.rev_adj[node_id]) >= 1 else 0),
            }

            if node.redundancy <= 1 and lost_paths > 0:
                if best_cut is None or lost_paths > best_cut["paths_dropped"]:
                    best_cut = {
                        "node_id": node_id,
                        "title": node.title,
                        "paths_dropped": lost_paths,
                        "disconnected_count": lost_paths,
                        "total_services": len(expected),
                    }

        return results, best_cut

    def detect_spofs(self) -> list[dict[str, Any]]:
        """
        Identify Single Points of Failure using exact deterministic checks:
        1. Articulation points (Tarjan cut vertices)
        2. Dominator tree from ingress nodes
        3. Direct node-removal simulation & min-cut analysis
        """
        visited: dict[str, bool] = {}
        tin: dict[str, int] = {}
        low: dict[str, int] = {}
        timer = 0
        is_cut: dict[str, bool] = {nid: False for nid in self.nodes}

        def dfs(u: str, p: str | None = None):
            nonlocal timer
            visited[u] = True
            tin[u] = low[u] = timer
            timer += 1
            children = 0

            for v in self.undirected_adj[u]:
                if v == p:
                    continue
                if v in visited:
                    low[u] = min(low[u], tin[v])
                else:
                    dfs(v, u)
                    low[u] = min(low[u], low[v])
                    if low[v] >= tin[u] and p is not None:
                        is_cut[u] = True
                    children += 1

            if p is None and children > 1:
                is_cut[u] = True

        for node_id in self.nodes:
            if node_id not in visited:
                dfs(node_id)

        _, dominated_children = self.compute_dominator_tree()
        removal_impact, min_cut = self.simulate_node_removals()
        min_cut_id = min_cut["node_id"] if min_cut else None

        spofs = []
        for node_id, cut in is_cut.items():
            node = self.nodes[node_id]
            in_deg = len(self.rev_adj[node_id])
            out_deg = len(self.adj[node_id])
            dominated_list = dominated_children.get(node_id, [])
            is_dominator = len(dominated_list) > 0
            impact = removal_impact.get(node_id, {})
            disconnected_count = impact.get("disconnected_count", 0)
            total_services = max(1, impact.get("total_services", len(self.nodes) - 1))

            is_critical_sink = node.role in ("database", "storage", "queue") and in_deg >= 1
            if (cut or is_dominator or disconnected_count > 0 or (in_deg >= 1 and out_deg >= 1) or is_critical_sink) and node.redundancy <= 1:
                if disconnected_count > 0:
                    explanation = (
                        f"{node.title} is a single point of failure: removing it disconnects "
                        f"{disconnected_count} of {total_services} services from ingress."
                    )
                elif is_critical_sink:
                    explanation = (
                        f"{node.title} is a single point of failure: 1 replica serves "
                        f"{in_deg} upstream service(s) with no failover."
                    )
                else:
                    explanation = (
                        f"{node.title} is a single point of failure: single-instance component "
                        f"with no failover redundancy."
                    )

                severity = "critical" if (cut or disconnected_count >= 2 or node_id == min_cut_id) else "high"
                spofs.append({
                    "node_id": node_id,
                    "title": node.title,
                    "role": node.role,
                    "in_degree": in_deg,
                    "out_degree": out_deg,
                    "is_articulation_point": cut,
                    "is_dominator": is_dominator,
                    "dominates_count": len(dominated_list),
                    "disconnected_count": disconnected_count,
                    "disconnected_node_ids": impact.get("disconnected_ids", []),
                    "is_min_cut_bottleneck": node_id == min_cut_id,
                    "severity": severity,
                    "explanation": explanation,
                    "reason": explanation,
                })
        return spofs

    def detect_bottlenecks(self) -> list[dict[str, Any]]:
        """Identify bottleneck services that handle disproportionate traffic ratios."""
        bottlenecks = []
        for node_id, node in self.nodes.items():
            in_deg = len(self.rev_adj[node_id])
            out_deg = len(self.adj[node_id])
            total_traffic_paths = in_deg * max(1, out_deg)

            if total_traffic_paths >= 4 or (in_deg >= 3 and node.role in ("service", "database")):
                bottlenecks.append({
                    "node_id": node_id,
                    "title": node.title,
                    "role": node.role,
                    "traffic_fan_in": in_deg,
                    "traffic_fan_out": out_deg,
                    "severity": "high" if total_traffic_paths >= 6 else "medium",
                    "explanation": f"High fan-in ({in_deg}) and fan-out ({out_deg}) creates a throughput choke point.",
                })
        return bottlenecks

    def detect_cycles(self) -> list[list[str]]:
        """Detect circular dependency loops using Tarjan's Strongly Connected Components."""
        index = 0
        indices: dict[str, int] = {}
        lowlinks: dict[str, int] = {}
        on_stack: dict[str, bool] = {}
        stack: list[str] = []
        sccs: list[list[str]] = []

        def strongconnect(node_id: str):
            nonlocal index
            indices[node_id] = index
            lowlinks[node_id] = index
            index += 1
            stack.append(node_id)
            on_stack[node_id] = True

            for neighbor in self.adj[node_id]:
                if neighbor not in indices:
                    strongconnect(neighbor)
                    lowlinks[node_id] = min(lowlinks[node_id], lowlinks[neighbor])
                elif on_stack[neighbor]:
                    lowlinks[node_id] = min(lowlinks[node_id], indices[neighbor])

            if lowlinks[node_id] == indices[node_id]:
                scc = []
                while True:
                    w = stack.pop()
                    on_stack[w] = False
                    scc.append(w)
                    if w == node_id:
                        break
                if len(scc) > 1:
                    sccs.append(scc)

        for node_id in self.nodes:
            if node_id not in indices:
                strongconnect(node_id)

        return sccs

    def audit_security_boundaries(self) -> list[dict[str, Any]]:
        """Detect security violations: unauthenticated public ingress, direct DB exposure, unencrypted links."""
        violations = []

        for node_id, node in self.nodes.items():
            # Check 1: Public ingress without authentication
            if node.is_public and not node.has_auth:
                violations.append({
                    "node_id": node_id,
                    "title": node.title,
                    "category": "authentication",
                    "severity": "critical",
                    "explanation": f"Public ingress '{node.title}' has no authentication or rate-limiting filter.",
                })

            # Check 2: Direct public access to database
            if node.is_public and node.role in ("database", "storage"):
                violations.append({
                    "node_id": node_id,
                    "title": node.title,
                    "category": "isolation",
                    "severity": "critical",
                    "explanation": f"Database '{node.title}' is directly accessible from the public network.",
                })

        for edge in self.edges:
            source = self.nodes.get(edge.source_id)
            target = self.nodes.get(edge.target_id)
            if not source or not target:
                continue

            # Check 3: Public ingress directly calling database
            if source.is_public and target.role in ("database", "storage"):
                violations.append({
                    "node_id": target.id,
                    "title": target.title,
                    "source_id": source.id,
                    "category": "boundary_leak",
                    "severity": "critical",
                    "explanation": f"Public ingress '{source.title}' queries '{target.title}' directly without a business service layer.",
                })

            # Check 4: Unencrypted link
            if not edge.encrypted and edge.protocol in ("http", "tcp"):
                violations.append({
                    "node_id": target.id,
                    "title": target.title,
                    "source_id": source.id,
                    "category": "encryption",
                    "severity": "medium",
                    "explanation": f"Data in transit between '{source.title}' and '{target.title}' is unencrypted ({edge.protocol}).",
                })

        return violations

    def compute_blast_radii(self) -> dict[str, dict[str, Any]]:
        """Simulate cascading blast-radius if each node drops."""
        total_nodes = len(self.nodes)
        blast_radii = {}

        for node_id, node in self.nodes.items():
            visited = set()
            queue = list(self.adj[node_id])

            while queue:
                curr = queue.pop(0)
                if curr not in visited:
                    visited.add(curr)
                    queue.extend(self.adj[curr])

            affected_count = len(visited)
            pct = round((affected_count / max(1, total_nodes - 1)) * 100, 1) if total_nodes > 1 else 0

            blast_radii[node_id] = {
                "title": node.title,
                "affected_node_ids": list(visited),
                "affected_count": affected_count,
                "impact_percentage": pct,
                "severity": "critical" if pct >= 60 else "high" if pct >= 30 else "low",
            }

        return blast_radii

    def compute_betweenness(self) -> dict[str, float]:
        """Compute Brandes shortest-path betweenness centrality scores for all nodes."""
        return compute_betweenness_centrality(list(self.nodes.keys()), self.adj)

    def analyze(self) -> GraphAnalysisResult:
        """Run complete topological analysis suite."""
        pagerank = self.compute_pagerank()
        betweenness = self.compute_betweenness()
        dominator_tree, _ = self.compute_dominator_tree()
        _, min_cut = self.simulate_node_removals()
        spofs = self.detect_spofs()
        bottlenecks = self.detect_bottlenecks()
        cycles = self.detect_cycles()
        security_violations = self.audit_security_boundaries()
        blast_radii = self.compute_blast_radii()

        # Compute metric scores (0 - 100)
        # Reliability Score
        rel_score = 100.0
        rel_score -= len(spofs) * 15.0
        rel_score -= len(cycles) * 20.0
        rel_score = max(10.0, min(100.0, rel_score))

        # Security Score
        sec_score = 100.0
        for v in security_violations:
            if v["severity"] == "critical":
                sec_score -= 25.0
            elif v["severity"] == "high":
                sec_score -= 15.0
            else:
                sec_score -= 5.0
            sec_score = max(10.0, min(100.0, sec_score))

        # Scalability Score
        scale_score = 100.0
        scale_score -= len(bottlenecks) * 12.0
        scale_score = max(10.0, min(100.0, scale_score))

        return GraphAnalysisResult(
            pagerank_scores=pagerank,
            bottleneck_nodes=bottlenecks,
            spof_nodes=spofs,
            circular_dependencies=cycles,
            security_violations=security_violations,
            blast_radii=blast_radii,
            reliability_score=round(rel_score, 1),
            security_score=round(sec_score, 1),
            scalability_score=round(scale_score, 1),
            betweenness_scores=betweenness,
            dominator_tree=dominator_tree,
            min_cut=min_cut,
        )
