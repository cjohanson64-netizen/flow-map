export type GraphEdgeV2 = {
  kind: "branch" | "bud" | "leaf" | "vine";
  from: string;
  to?: string;
  label?: string;
  key?: string;
  value?: any;
};

export type GraphContractV2 = {
  root: string | null;
  nodes: string[];
  edges: GraphEdgeV2[];
};

export type GraphContract = GraphContractV2;

export type ArtifactEnvelope = {
  type: string;
  value: any;
  meta?: any;
};

export type RunTatResult = {
  value: any;
  artifacts: ArtifactEnvelope[];
};
