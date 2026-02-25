import { err } from "../runtime/errors.js";
import { expectGraph } from "../graph/graphShape.js";
import { cloneGraphEdges, edgeSignature } from "../graph/edgeUtils.js";

function graftCore({ input, args }) {
  expectGraph(input, "Graft");
  const subtree = args.subtree ?? args._;
  if (!subtree || typeof subtree !== "object") {
    err("Graft expects subtree={nodes:[],edges:[{kind,from,to?,label?,key?,value?}]}");
  }

  const nodes = input.nodes.slice();
  const nodeSet = new Set(nodes);
  for (const n of subtree.nodes ?? []) {
    if (!nodeSet.has(n)) {
      nodeSet.add(n);
      nodes.push(n);
    }
  }

  const edges = cloneGraphEdges(input.edges);
  const edgeSet = new Set(edges.map((edge) => edgeSignature(edge)));
  for (const edge of cloneGraphEdges(subtree.edges ?? [])) {
    const key = edgeSignature(edge);
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push(edge);
    }
  }

  return { nodes, edges, root: input.root };
}

export { graftCore };
