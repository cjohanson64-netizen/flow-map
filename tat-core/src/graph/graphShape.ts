import { err } from "../runtime/errors.js";
import { cloneGraphEdges } from "./edgeUtils.js";

function isGraphShape(v) {
  return !!(v && typeof v === "object" && Array.isArray(v.nodes) && Array.isArray(v.edges));
}

function expectGraph(v, op) {
  if (!isGraphShape(v)) {
    err(
      `${op} expects graph shape {nodes:[], edges:[{kind,from,to?,label?,key?,value?}], root}`,
    );
  }
}

function cloneGraphContract(g: any) {
  const nodes = Array.isArray(g?.nodes) ? g.nodes.slice() : [];
  const edges = cloneGraphEdges(g?.edges);
  const root = g?.root ?? (nodes[0] ?? null);
  return { nodes, edges, root };
}

export { isGraphShape, expectGraph, cloneGraphContract };
