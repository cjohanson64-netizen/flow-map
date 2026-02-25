import { runTat } from "../runtime/runTat.js";

function assert(condition: any, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

function findLeafValue(graph: any, from: string, key: string) {
  const edge = (graph?.edges ?? []).find(
    (e: any) => e?.kind === "leaf" && e.from === from && e.key === key,
  );
  return edge?.value;
}

function runCase(name: string, source: string, check: (graph: any) => void) {
  const result = runTat(source);
  const graph = result?.value;

  assert(graph && Array.isArray(graph.nodes), `${name}: missing nodes`);
  assert(Array.isArray(graph.edges), `${name}: missing edges`);

  check(graph);
  console.log(`ok - ${name}`);
}

runCase(
  "multiline nested arrays",
  `
node region.front.head

graft.leaf region.front.head.polygon =
  [[160,20],[200,20],[215,55]]
`,
  (graph) => {
    const value = findLeafValue(graph, "region.front.head", "polygon");
    assert(Array.isArray(value), "polygon should be an array");
    assert(Array.isArray(value[0]), "polygon should contain nested arrays");
    assert(value[0][0] === 160 && value[0][1] === 20, "polygon coordinates should parse");
  },
);

runCase(
  "multiline simple array",
  `
node pathway.anatomy.muscular.upperTorso

graft.leaf pathway.anatomy.muscular.upperTorso.regions =
  ["region.front.leftShoulder","region.front.chest"]
`,
  (graph) => {
    const value = findLeafValue(graph, "pathway.anatomy.muscular.upperTorso", "regions");
    assert(Array.isArray(value), "regions should be an array");
    assert(value.length === 2, "regions should have two items");
    assert(value[1] === "region.front.chest", "regions item should parse");
  },
);

runCase(
  "multiline object",
  `
node example.node

graft.leaf example.node.meta =
  {"a":1,"b":[2,3]}
`,
  (graph) => {
    const value = findLeafValue(graph, "example.node", "meta");
    assert(value && typeof value === "object", "meta should be an object");
    assert(value.a === 1, "meta.a should be parsed");
    assert(Array.isArray(value.b) && value.b[1] === 3, "meta.b should be parsed");
  },
);

runCase(
  "single line leaves still work",
  `
node x
node a
node n

graft.leaf x.y = [1,2,3]
graft.leaf a.b = "hi"
graft.leaf n.v = 42
`,
  (graph) => {
    const arr = findLeafValue(graph, "x", "y");
    const str = findLeafValue(graph, "a", "b");
    const num = findLeafValue(graph, "n", "v");

    assert(Array.isArray(arr) && arr.length === 3, "single-line array should parse");
    assert(str === "hi", "single-line string should parse");
    assert(num === 42, "single-line number should parse");
  },
);

console.log("parserMultiline.test complete");
