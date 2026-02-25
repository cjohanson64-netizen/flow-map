import { getLeaf, getLeaves, outEdges } from "./tatAdapter.js";

const OVERLAYS_ID = "overlays";
const CONCEPTS_ID = "concepts";

function uniqueById(items) {
  const seen = new Set();

  return items.filter((item) => {
    if (!item?.id || seen.has(item.id)) {
      return false;
    }

    seen.add(item.id);
    return true;
  });
}

function getScanOrder(graph, nodeId) {
  const budEdge = (graph?.edges ?? []).find(
    (edge) => edge?.kind === "bud" && edge.from === nodeId && edge.key === "scan_order",
  );
  return typeof budEdge?.value === "number" ? budEdge.value : null;
}

function getCentroid(graph, nodeId) {
  const polygon = getLeaf(graph, nodeId, "polygon");
  if (!Array.isArray(polygon) || polygon.length === 0) return { cx: Infinity, cy: Infinity };

  let sx = 0;
  let sy = 0;
  let n = 0;
  for (const point of polygon) {
    if (!Array.isArray(point) || point.length < 2) continue;
    sx += point[0];
    sy += point[1];
    n += 1;
  }
  if (n === 0) return { cx: Infinity, cy: Infinity };
  return { cx: sx / n, cy: sy / n };
}

function sortRegions(graph, list) {
  const enriched = list.map((region) => {
    const scanOrder = getScanOrder(graph, region.id);
    const { cx, cy } = getCentroid(graph, region.id);
    return { ...region, scanOrder, cx, cy };
  });

  enriched.sort((a, b) => {
    if (a.scanOrder != null && b.scanOrder != null) return a.scanOrder - b.scanOrder;
    if (a.scanOrder != null) return -1;
    if (b.scanOrder != null) return 1;
    return a.cy - b.cy || a.cx - b.cx;
  });

  return enriched;
}

export function listCanonicalRegions(graph) {
  const frontIds = outEdges(graph, "canonical.body.front", { kind: "branch", label: "region" })
    .map((edge) => edge?.to)
    .filter(Boolean);

  const backIds = outEdges(graph, "canonical.body.back", { kind: "branch", label: "region" })
    .map((edge) => edge?.to)
    .filter(Boolean);

  const mk = (id, view) => ({ id, view, name: getLeaf(graph, id, "name") ?? id });

  return {
    front: sortRegions(graph, frontIds.map((id) => mk(id, "front"))),
    back: sortRegions(graph, backIds.map((id) => mk(id, "back"))),
  };
}

export function getCanonicalRegions(graph) {
  const canonical = listCanonicalRegions(graph);
  return uniqueById([
    ...(canonical.front || []).map((region) => ({
      ...region,
      side: "front",
      leaves: getLeaves(graph, region.id),
    })),
    ...(canonical.back || []).map((region) => ({
      ...region,
      side: "back",
      leaves: getLeaves(graph, region.id),
    })),
  ]);
}

function getOverlayPacks(graph) {
  return outEdges(graph, OVERLAYS_ID, { kind: "branch", label: "pack" })
    .map((edge) => edge?.to)
    .filter(Boolean);
}

function getPackPathwayIds(graph) {
  const ids = [];

  for (const packId of getOverlayPacks(graph)) {
    const pathwayEdges = outEdges(graph, packId, { kind: "branch", label: "pathway" });
    for (const edge of pathwayEdges) {
      if (edge?.to) {
        ids.push(edge.to);
      }
    }
  }

  return [...new Set(ids)];
}

export function getRegionPathways(graph, regionId) {
  const regionView = typeof regionId === "string" && regionId.startsWith("region.back.")
    ? "back"
    : "front";
  return getPackPathwayIds(graph)
    .map((pathwayId) => {
      const leaves = getLeaves(graph, pathwayId) || {};
      return { id: pathwayId, leaves };
    })
    .filter(({ leaves }) => {
      if (leaves.type !== "region") {
        return false;
      }
      if (leaves.view && leaves.view !== regionView) {
        return false;
      }
      return Array.isArray(leaves.regions) && leaves.regions.includes(regionId);
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function getConceptsForPathways(graph, pathways) {
  const pathwayIds = new Set(pathways.map((pathway) => pathway.id));
  if (pathwayIds.size === 0) {
    return [];
  }

  const conceptSetIds = outEdges(graph, CONCEPTS_ID, { kind: "branch", label: "set" })
    .map((edge) => edge?.to)
    .filter(Boolean);

  const concepts = [];

  for (const setId of conceptSetIds) {
    const conceptIds = outEdges(graph, setId, { kind: "branch", label: "concept" })
      .map((edge) => edge?.to)
      .filter(Boolean);

    for (const conceptId of conceptIds) {
      const describedPathwayIds = outEdges(graph, conceptId, {
        kind: "branch",
        label: "describes",
      })
        .map((edge) => edge?.to)
        .filter((id) => id && pathwayIds.has(id));

      if (describedPathwayIds.length === 0) {
        continue;
      }

      concepts.push({
        id: conceptId,
        leaves: getLeaves(graph, conceptId) || {},
        title: getLeaf(graph, conceptId, "title") || getLeaf(graph, conceptId, "name"),
        tags: getLeaf(graph, conceptId, "tags"),
        prompts: getLeaf(graph, conceptId, "prompts"),
        pathwayIds: [...new Set(describedPathwayIds)],
      });
    }
  }

  return uniqueById(concepts).sort((a, b) => a.id.localeCompare(b.id));
}
