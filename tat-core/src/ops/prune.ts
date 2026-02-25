import { err } from "../runtime/errors.js";
import { expectGraph } from "../graph/graphShape.js";
import { cloneGraphEdges } from "../graph/edgeUtils.js";

function pruneCore({ input, args }) {
  expectGraph(input, "Prune");
  const range = args.range;
  if (!Array.isArray(range) || range.length !== 2) err("Prune expects range=[start,end]");
  const [start, end] = range.map(Number);
  if (!Number.isInteger(start) || !Number.isInteger(end)) err("Prune range must be integers");
  const removed = new Set(input.nodes.slice(start, end));
  const nodes = input.nodes.filter((n) => !removed.has(n));
  const edges = cloneGraphEdges(input.edges).filter((edge) => {
    if (removed.has(edge.from)) return false;
    if (typeof edge.to === "string" && removed.has(edge.to)) return false;
    return true;
  });
  const root = removed.has(input.root) ? (nodes[0] ?? null) : input.root;
  return { nodes, edges, root };
}

export { pruneCore };
