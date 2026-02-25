const REL_KINDS = new Set(["branch", "vine"]);

function asString(value: any): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function normalizeKind(value: any, fallback = "branch") {
  if (value === "branch" || value === "bud" || value === "leaf" || value === "vine") {
    return value;
  }
  return fallback;
}

function normalizeEdge(edge: any) {
  if (Array.isArray(edge)) {
    const from = asString(edge[0]);
    if (!from) return null;

    if (edge.length >= 3) {
      const to = asString(edge[2]);
      if (!to) return null;
      const label = edge[1] == null ? undefined : String(edge[1]);
      return { kind: "branch" as const, from, to, ...(label ? { label } : {}) };
    }

    const to = asString(edge[1]);
    if (!to) return null;
    return { kind: "branch" as const, from, to };
  }

  if (!edge || typeof edge !== "object") return null;

  const from = asString(edge.from);
  if (!from) return null;

  const fallbackKind = edge.key != null ? "leaf" : "branch";
  const kind = normalizeKind(edge.kind, fallbackKind);
  const to = asString(edge.to);
  const label = edge.label == null ? undefined : String(edge.label);
  const key = edge.key == null ? undefined : String(edge.key);

  const out: any = { kind, from };
  if (to) out.to = to;
  if (label) out.label = label;
  if (key) out.key = key;
  if (Object.prototype.hasOwnProperty.call(edge, "value")) out.value = edge.value;
  return out;
}

function cloneGraphEdges(edges: any[]) {
  if (!Array.isArray(edges)) return [];
  return edges.map(normalizeEdge).filter(Boolean);
}

function edgePairsFromEdges(edges: any[]) {
  const pairs: [string, string][] = [];
  for (const edge of cloneGraphEdges(edges)) {
    if (!REL_KINDS.has(edge.kind)) continue;
    if (typeof edge.to !== "string") continue;
    pairs.push([edge.from, edge.to]);
  }
  return pairs;
}

function edgeEndpoints(edge: any) {
  const e = normalizeEdge(edge);
  if (!e) return { from: null, to: null };
  return { from: e.from, to: e.to ?? null };
}

function edgeSignature(edge: any) {
  const e = normalizeEdge(edge);
  if (!e) return "";
  return JSON.stringify({
    kind: e.kind,
    from: e.from,
    to: e.to ?? null,
    label: e.label ?? null,
    key: e.key ?? null,
    value: Object.prototype.hasOwnProperty.call(e, "value") ? e.value : null,
  });
}

function mapEdgeNodes(edge: any, mapper: (id: string) => string) {
  const e = normalizeEdge(edge);
  if (!e) return null;
  const out: any = { ...e, from: mapper(e.from) };
  if (e.to) out.to = mapper(e.to);
  return out;
}

function isTraversableEdge(edge: any) {
  const e = normalizeEdge(edge);
  return !!(e && REL_KINDS.has(e.kind) && typeof e.to === "string");
}

export {
  cloneGraphEdges,
  edgeEndpoints,
  edgePairsFromEdges,
  edgeSignature,
  isTraversableEdge,
  mapEdgeNodes,
  normalizeEdge,
};
