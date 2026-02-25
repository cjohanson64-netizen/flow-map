import { cloneGraphContract, isGraphShape } from "../graph/graphShape.js";
import { err } from "../runtime/errors.js";

function nodeCore({ input, args }: any) {
  const nodeId = args?.node ?? args?.id;
  if (typeof nodeId !== "string" || nodeId.length === 0) {
    err('node expects node="X"');
  }

  const graph = isGraphShape(input) ? cloneGraphContract(input) : cloneGraphContract({});
  if (!graph.nodes.includes(nodeId)) graph.nodes.push(nodeId);
  if (!graph.root) graph.root = nodeId;

  return graph;
}

export { nodeCore };
