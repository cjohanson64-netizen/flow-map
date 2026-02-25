import { getLeaves } from "./tatAdapter.js";

export function outEdges(graph, fromId, { kind, label } = {}) {
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];
  return edges.filter((edge) => {
    if (!edge || edge.from !== fromId) return false;
    if (kind && edge.kind !== kind) return false;
    if (label && edge.label !== label) return false;
    return true;
  });
}

export function inEdges(graph, toId, { kind, label } = {}) {
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];
  return edges.filter((edge) => {
    if (!edge || edge.to !== toId) return false;
    if (kind && edge.kind !== kind) return false;
    if (label && edge.label !== label) return false;
    return true;
  });
}

export function budsForNode(graph, nodeId) {
  const out = {};
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];

  for (const edge of edges) {
    if (!edge || edge.kind !== "bud" || edge.from !== nodeId || typeof edge.key !== "string") {
      continue;
    }
    out[edge.key] = edge.value;
  }

  return out;
}

export function leavesForNode(graph, nodeId) {
  return getLeaves(graph, nodeId) || {};
}

export function groupEdges(edges) {
  const grouped = {};

  for (const edge of Array.isArray(edges) ? edges : []) {
    if (!edge || !edge.kind) continue;
    const kind = edge.kind;
    const label = edge.label || "(none)";

    if (!grouped[kind]) grouped[kind] = {};
    if (!grouped[kind][label]) grouped[kind][label] = [];
    grouped[kind][label].push(edge);
  }

  return grouped;
}

export function allKinds(graph) {
  const kinds = new Set();
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];

  for (const edge of edges) {
    if (edge?.kind) kinds.add(edge.kind);
  }

  return [...kinds].sort((a, b) => String(a).localeCompare(String(b)));
}

export function allLabels(graph) {
  const labels = new Set();
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];

  for (const edge of edges) {
    if (edge?.label) labels.add(edge.label);
  }

  return [...labels].sort((a, b) => String(a).localeCompare(String(b)));
}
