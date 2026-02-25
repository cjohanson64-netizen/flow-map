# @tryangletree/core

Standalone TAT v1.1 language engine extracted from the Language app.

## Build

```bash
npm install
npm run build
```

## Usage

```ts
import { runTat } from "@tryangletree/core";

const tatSource = `
@g:
  nodes: ["A", "B"]
  edges: [["A", "B"]]
  root: "A"

g := @g
g -> @wander(steps: 2)
`;

const result = runTat(tatSource);
console.log(result.value);
console.log(result.artifacts);
```
