import { cloneGraphContract } from "../graph/graphShape.js";

function seedgraphCore({ input }) {
  const v = input && typeof input === "object" ? input : {};
  return cloneGraphContract(v);
}

export { seedgraphCore };
