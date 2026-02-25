// app/src/features/FlowMapDebug/tat/tatAdapter.js

import { runTat } from "@tat-core/index.js";

const FLOWMAP_TAT_PATHS = [
  "root.tat",
  "canonical/body.front.tat",
  "canonical/body.back.tat",
  "overlays/anatomy.systems.tat",
  "overlays/chakra.7classic.tat",
  "overlays/tcm.meridians.tat",
  "concepts/anatomy.tat",
  "concepts/chakra7.tat",
  "concepts/tcm.tat",
];

function edgeSignature(edge) {
  return JSON.stringify({
    kind: edge.kind,
    from: edge.from,
    to: edge.to ?? null,
    label: edge.label ?? null,
    key: edge.key ?? null,
    value: Object.prototype.hasOwnProperty.call(edge, "value") ? edge.value : null,
  });
}

function coerceLeafValue(value) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return value;
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return value;
    }
  }
  return value;
}

function normalizeGraphV2(rawGraph, sourceUrl) {
  if (!rawGraph || !Array.isArray(rawGraph.nodes) || !Array.isArray(rawGraph.edges)) {
    throw new Error(
      `tat-core did not return GraphContractV2 for ${sourceUrl}: expected {root,nodes,edges}`,
    );
  }

  const edges = rawGraph.edges
    .filter((edge) => edge && typeof edge === "object" && typeof edge.from === "string")
    .map((edge) => ({
      kind: edge.kind,
      from: edge.from,
      ...(typeof edge.to === "string" ? { to: edge.to } : {}),
      ...(edge.label != null ? { label: edge.label } : {}),
      ...(edge.key != null ? { key: edge.key } : {}),
      ...(Object.prototype.hasOwnProperty.call(edge, "value")
        ? { value: coerceLeafValue(edge.value) }
        : {}),
    }));

  return {
    root: rawGraph.root ?? null,
    nodes: rawGraph.nodes.filter((n) => typeof n === "string"),
    edges,
  };
}

function toBaseDirUrl(rootTatUrl) {
  const safeRoot = "/tat/flowmap/root.tat";
  const normalized = String(rootTatUrl || "").trim();
  const chosenRoot =
    normalized && !normalized.startsWith("data:") ? normalized : safeRoot;
  if (typeof window !== "undefined") {
    return new URL("/tat/flowmap/", window.location.href);
  }
  const idx = chosenRoot.lastIndexOf("/");
  const basePath = idx >= 0 ? chosenRoot.slice(0, idx + 1) : "/tat/flowmap/";
  return new URL(basePath, "http://localhost");
}

export async function loadTatGraph({ rootTatUrl }) {
  const baseDirUrl = toBaseDirUrl(rootTatUrl);

  const graphs = await Promise.all(
    FLOWMAP_TAT_PATHS.map(async (relativePath) => {
      const cleanPath = String(relativePath).replace(/^\.?\//, "");
      const fileUrl = new URL(cleanPath, baseDirUrl).toString();
      const res = await fetch(fileUrl);
      if (!res.ok) {
        throw new Error(`Failed to load TAT file: ${fileUrl}`);
      }
      const source = await res.text();
      const result = runTat(source);
      return normalizeGraphV2(result?.value, fileUrl);
    }),
  );

  const nodeSet = new Set();
  const mergedEdges = [];
  const seenEdges = new Set();
  let mergedRoot = null;

  for (const graph of graphs) {
    if (!mergedRoot && graph.root) mergedRoot = graph.root;
    for (const nodeId of graph.nodes) nodeSet.add(nodeId);
    for (const edge of graph.edges) {
      const key = edgeSignature(edge);
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      mergedEdges.push(edge);
      nodeSet.add(edge.from);
      if (edge.to) nodeSet.add(edge.to);
    }
  }

  const leaves = new Map();
  for (const edge of mergedEdges) {
    if (edge.kind !== "leaf" || typeof edge.key !== "string") continue;
    const leafBag = leaves.get(edge.from) ?? {};
    leafBag[edge.key] = edge.value;
    leaves.set(edge.from, leafBag);
  }

  return {
    nodes: nodeSet,
    edges: mergedEdges,
    root: mergedRoot,
    leaves,
  };
}

export function getLeaves(graph, nodeId) {
  if (!graph || !graph.leaves) return undefined;
  if (graph.leaves instanceof Map) return graph.leaves.get(nodeId);
  return graph.leaves[nodeId];
}

export function getLeaf(graph, nodeId, key) {
  const leafBag = getLeaves(graph, nodeId);
  if (!leafBag) return undefined;
  return leafBag[key];
}

export function outEdges(graph, fromId, { kind, label } = {}) {
  const edges = graph?.edges ?? [];

  return edges.filter((e) => {
    if (e.from !== fromId) return false;

    if (kind && e.kind !== kind) return false;

    if (label && e.label !== label) return false;

    return true;
  });
}
