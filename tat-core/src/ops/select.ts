import { err } from "../runtime/errors.js";
import { expectGraph } from "../graph/graphShape.js";
import { cloneGraphEdges } from "../graph/edgeUtils.js";

function selectCore({ input, args }) {
  expectGraph(input, "Select");

  if (args.nodes != null) {
    if (!Array.isArray(args.nodes)) err("Select nodes must be an array");
    if (args.nodes.some((n) => typeof n !== "string")) err("Select nodes must contain strings");
  }
  if (args.root != null && typeof args.root !== "string") err("Select root must be a string");

  if (args.nodes == null) {
    const edges = cloneGraphEdges(input.edges);
    return {
      nodes: input.nodes.slice(),
      edges,
      root: input.root ?? null,
    };
  }

  const wanted = new Set(args.nodes);
  const nodes = input.nodes.filter((n) => wanted.has(n));
  const kept = new Set(nodes);
  const edges = cloneGraphEdges(input.edges).filter((edge) => {
    if (!kept.has(edge.from)) return false;
    if (typeof edge.to === "string" && !kept.has(edge.to)) return false;
    return true;
  });

  let root = null;
  if (typeof args.root === "string" && kept.has(args.root)) root = args.root;
  else if (kept.has(input.root)) root = input.root;
  else root = nodes[0] ?? null;

  return { nodes, edges, root };
}

export { selectCore };
