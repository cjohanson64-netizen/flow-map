import { err } from "../runtime/errors.js";
import { cloneGraphContract, isGraphShape } from "../graph/graphShape.js";
import { edgeSignature, normalizeEdge } from "../graph/edgeUtils.js";

function emptyGraph() {
  return {
    nodes: [],
    edges: [],
    root: null,
  };
}

function normalizeGraph(input: any) {
  if (isGraphShape(input)) return cloneGraphContract(input);
  return emptyGraph();
}

function ensureNode(graph: any, nodeId: string) {
  if (!graph.nodes.includes(nodeId)) graph.nodes.push(nodeId);
  if (!graph.root) graph.root = nodeId;
}

function upsertSingleKeyEdge(graph: any, edgeKind: "leaf" | "bud", from: string, key: string, value: any) {
  let replaced = false;
  graph.edges = graph.edges.map((rawEdge: any) => {
    const edge = normalizeEdge(rawEdge);
    if (!edge) return rawEdge;
    if (edge.kind === edgeKind && edge.from === from && edge.key === key) {
      replaced = true;
      return { kind: edgeKind, from, key, value };
    }
    return edge;
  });

  if (!replaced) {
    graph.edges.push({ kind: edgeKind, from, key, value });
  }
}

function addUniqueEdge(graph: any, edge: any) {
  const normalized = normalizeEdge(edge);
  if (!normalized) return;
  const wanted = edgeSignature(normalized);
  const exists = graph.edges.some((existing: any) => edgeSignature(existing) === wanted);
  if (!exists) graph.edges.push(normalized);
}

function getArg(args: any, key: string, fallback = null) {
  if (args && Object.prototype.hasOwnProperty.call(args, key)) return args[key];
  return fallback;
}

function validateString(value: any, label: string) {
  if (typeof value !== "string" || value.length === 0) err(`${label} must be a non-empty string`);
}

function graftBranch({ input, args }: any) {
  const graph = normalizeGraph(input);
  const subject = getArg(args, "subject") ?? getArg(args, "from");
  const relation = getArg(args, "relation") ?? getArg(args, "label");
  const object = getArg(args, "object") ?? getArg(args, "to");

  validateString(subject, "subject");
  validateString(object, "object");

  ensureNode(graph, subject);
  ensureNode(graph, object);
  addUniqueEdge(graph, {
    kind: "branch",
    from: subject,
    to: object,
    ...(relation ? { label: String(relation) } : {}),
  });
  return graph;
}

function graftBud({ input, args }: any) {
  const graph = normalizeGraph(input);
  const entity = getArg(args, "entity");
  const key = getArg(args, "dimension") ?? getArg(args, "key");
  const value = getArg(args, "value");

  validateString(entity, "entity");
  validateString(key, "key");

  ensureNode(graph, entity);
  upsertSingleKeyEdge(graph, "bud", entity, key, value);
  return graph;
}

function graftLeaf({ input, args }: any) {
  const graph = normalizeGraph(input);
  const entity = getArg(args, "entity");
  const key = getArg(args, "key");
  const value = getArg(args, "value");

  validateString(entity, "entity");
  validateString(key, "key");

  ensureNode(graph, entity);
  upsertSingleKeyEdge(graph, "leaf", entity, key, value);
  return graph;
}

function graftVine({ input, args }: any) {
  const graph = normalizeGraph(input);
  const from = getArg(args, "from") ?? getArg(args, "entity");
  const to = getArg(args, "to");
  const label = getArg(args, "label") ?? getArg(args, "dimension");

  validateString(from, "from");
  validateString(to, "to");

  ensureNode(graph, from);
  ensureNode(graph, to);
  addUniqueEdge(graph, {
    kind: "vine",
    from,
    to,
    ...(label ? { label: String(label) } : {}),
  });
  return graph;
}

function pruneBranch({ input, args }: any) {
  const graph = normalizeGraph(input);
  const subject = getArg(args, "subject") ?? getArg(args, "from");
  const relation = getArg(args, "relation") ?? getArg(args, "label");
  const object = getArg(args, "object") ?? getArg(args, "to");

  validateString(subject, "subject");
  validateString(object, "object");

  graph.edges = graph.edges.filter((rawEdge: any) => {
    const edge = normalizeEdge(rawEdge);
    if (!edge) return false;
    if (edge.kind !== "branch") return true;
    if (edge.from !== subject || edge.to !== object) return true;
    if (relation == null) return false;
    return String(edge.label ?? "") !== String(relation);
  });
  return graph;
}

function pruneBud({ input, args }: any) {
  const graph = normalizeGraph(input);
  const entity = getArg(args, "entity");
  const key = getArg(args, "dimension") ?? getArg(args, "key");

  validateString(entity, "entity");
  validateString(key, "key");

  graph.edges = graph.edges.filter((rawEdge: any) => {
    const edge = normalizeEdge(rawEdge);
    if (!edge) return false;
    return !(edge.kind === "bud" && edge.from === entity && edge.key === key);
  });
  return graph;
}

function pruneLeaf({ input, args }: any) {
  const graph = normalizeGraph(input);
  const entity = getArg(args, "entity");
  const key = getArg(args, "key");

  validateString(entity, "entity");
  validateString(key, "key");

  graph.edges = graph.edges.filter((rawEdge: any) => {
    const edge = normalizeEdge(rawEdge);
    if (!edge) return false;
    return !(edge.kind === "leaf" && edge.from === entity && edge.key === key);
  });
  return graph;
}

function pruneVine({ input, args }: any) {
  const graph = normalizeGraph(input);
  const from = getArg(args, "from") ?? getArg(args, "entity");
  const to = getArg(args, "to");
  const label = getArg(args, "label") ?? getArg(args, "dimension");

  validateString(from, "from");

  graph.edges = graph.edges.filter((rawEdge: any) => {
    const edge = normalizeEdge(rawEdge);
    if (!edge) return false;
    if (edge.kind !== "vine") return true;
    if (edge.from !== from) return true;
    if (to != null && edge.to !== to) return true;
    if (label != null && String(edge.label ?? "") !== String(label)) return true;
    return false;
  });
  return graph;
}

function assay({ input, args }: any) {
  return graftBud({ input, args: { entity: args.entity, key: args.metric, value: args.value } });
}

export {
  graftBranch,
  graftBud,
  graftLeaf,
  graftVine,
  pruneBranch,
  pruneBud,
  pruneLeaf,
  pruneVine,
  assay,
};
