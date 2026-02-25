import { err } from "../runtime/errors.js";
import { expectGraph } from "../graph/graphShape.js";
import { mapEdgeNodes } from "../graph/edgeUtils.js";

function swapCore({ input, args }) {
  expectGraph(input, "Swap");
  if (typeof args.nodea !== "string" || typeof args.nodeb !== "string") {
    err('Swap expects nodeA="X", nodeB="Y"');
  }
  const map = (s) => (s === args.nodea ? args.nodeb : s === args.nodeb ? args.nodea : s);
  const edges = input.edges.map((edge) => mapEdgeNodes(edge, map)).filter(Boolean);
  return {
    ...input,
    nodes: input.nodes.map(map),
    edges,
    root: input.root ? map(input.root) : null,
  };
}

export { swapCore };
