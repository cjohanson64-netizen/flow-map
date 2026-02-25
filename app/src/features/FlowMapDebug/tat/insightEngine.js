import { getLeaves } from "./tatAdapter.js";
import { inEdges, outEdges } from "./graphSelectors.js";
import { pointInPolygon, polylineIntersectsPolygon } from "./geometry.js";

function toNodeIdList(graph) {
  if (!graph?.nodes) return [];
  if (Array.isArray(graph.nodes)) return graph.nodes.filter((id) => typeof id === "string");
  if (graph.nodes instanceof Set) return [...graph.nodes].filter((id) => typeof id === "string");
  return [];
}

function byText(a, b) {
  return String(a || "").localeCompare(String(b || ""));
}

function dedupeById(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

function regionViewFromId(regionId) {
  if (typeof regionId !== "string") return "";
  if (regionId.startsWith("region.front.")) return "front";
  if (regionId.startsWith("region.back.")) return "back";
  return "";
}

function getBud(graph, nodeId, key) {
  return (graph?.edges ?? []).find(
    (edge) => edge?.kind === "bud" && edge?.from === nodeId && edge?.key === key,
  )?.value;
}

function mirrorPointX(point, centerX = 96) {
  if (!Array.isArray(point) || point.length < 2) return point;
  return [2 * centerX - Number(point[0]), Number(point[1])];
}

function mirrorLineGeometryX(geometry, centerX = 96) {
  if (!Array.isArray(geometry)) return geometry;
  return geometry.map((point) => mirrorPointX(point, centerX));
}

function normalizeRegionsLeaf(regions) {
  if (Array.isArray(regions)) return regions;
  if (typeof regions === "string") {
    const trimmed = regions.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
  }
  return [];
}

function pathwayMatchesRegion(pathwayLeaves, regionId, regionPolygon) {
  const type = pathwayLeaves?.type;

  if (type === "region") {
    return normalizeRegionsLeaf(pathwayLeaves.regions).includes(regionId);
  }

  if (type === "point") {
    return pointInPolygon(pathwayLeaves.geometry, regionPolygon);
  }

  if (type === "line") {
    return polylineIntersectsPolygon(pathwayLeaves.geometry, regionPolygon);
  }

  return false;
}

function collectMatchingPathways(graph, regionId) {
  const regionLeaves = getLeaves(graph, regionId) || {};
  const regionPolygon = regionLeaves.polygon;
  const regionView = regionViewFromId(regionId) || regionLeaves.view || "";

  return toNodeIdList(graph)
    .filter((nodeId) => nodeId.startsWith("pathway."))
    .map((pathwayId) => ({
      id: pathwayId,
      leaves: getLeaves(graph, pathwayId) || {},
    }))
    .map(({ id, leaves }) => {
      const mirrorForBack = getBud(graph, id, "mirror_for_back");
      const allowBackMirror =
        regionView === "back" &&
        id.startsWith("pathway.tcm.") &&
        leaves.type === "line" &&
        leaves.view === "front" &&
        mirrorForBack !== false;
      const effectiveLeaves = allowBackMirror
        ? {
            ...leaves,
            view: "back",
            geometry: mirrorLineGeometryX(leaves.geometry, 96),
          }
        : leaves;
      return { id, leaves, effectiveLeaves };
    })
    .filter(({ effectiveLeaves }) => {
      if (
        regionView &&
        effectiveLeaves.view &&
        effectiveLeaves.view !== regionView &&
        effectiveLeaves.view !== "both"
      ) {
        return false;
      }
      return pathwayMatchesRegion(effectiveLeaves, regionId, regionPolygon);
    });
}

function resolvePackId(graph, pathwayId) {
  const edge = outEdges(graph, pathwayId, { kind: "branch", label: "in_pack" }).find(
    (candidate) => candidate?.to,
  );
  return edge?.to || "(unpacked)";
}

function pathwayConcepts(graph, pathwayId) {
  const edges = inEdges(graph, pathwayId, { kind: "branch", label: "describes" });

  return edges
    .map((edge) => edge?.from)
    .filter((fromId) => typeof fromId === "string" && fromId.startsWith("concept."))
    .map((conceptId) => {
      const leaves = getLeaves(graph, conceptId) || {};
      return {
        id: conceptId,
        title: leaves.title || leaves.name || conceptId,
        tags: Array.isArray(leaves.tags) ? leaves.tags : [],
        description: leaves.description || "",
        prompts: Array.isArray(leaves.prompts) ? leaves.prompts : [],
      };
    });
}

export function getInsightsForRegion(graph, regionId) {
  if (!graph || !regionId) {
    return { regionId, groups: [], activePathways: [] };
  }

  const pathways = collectMatchingPathways(graph, regionId);
  const groupsByPack = new Map();
  const activePathways = [];

  for (const pathway of pathways) {
    const packId = resolvePackId(graph, pathway.id);
    const packLeaves = getLeaves(graph, packId) || {};

    if (!groupsByPack.has(packId)) {
      groupsByPack.set(packId, {
        packId,
        packName: packLeaves.name || packId,
        category: packLeaves.category || "",
        version: packLeaves.version || "",
        pathways: [],
        concepts: [],
      });
    }

    const group = groupsByPack.get(packId);
    group.pathways.push({
      id: pathway.id,
      name: pathway.effectiveLeaves.name || pathway.id,
      type: pathway.effectiveLeaves.type || "",
      view: pathway.effectiveLeaves.view || "",
    });
    activePathways.push({
      id: pathway.id,
      packId,
      packName: packLeaves.name || packId,
      category: packLeaves.category || "",
      type: pathway.effectiveLeaves.type || "",
      view: pathway.effectiveLeaves.view || "",
      geometry: pathway.effectiveLeaves.geometry,
      color: pathway.effectiveLeaves.color,
      regions: Array.isArray(pathway.effectiveLeaves.regions)
        ? pathway.effectiveLeaves.regions
        : [],
    });

    group.concepts.push(...pathwayConcepts(graph, pathway.id));
  }

  const groups = [...groupsByPack.values()]
    .map((group) => ({
      ...group,
      pathways: dedupeById(group.pathways).sort((a, b) => byText(a.name, b.name)),
      concepts: dedupeById(group.concepts).sort((a, b) => byText(a.title, b.title)),
    }))
    .sort((a, b) => {
      const categoryCmp = byText(a.category, b.category);
      if (categoryCmp !== 0) return categoryCmp;
      return byText(a.packName, b.packName);
    });

  return { regionId, groups, activePathways: dedupeById(activePathways) };
}

export function getAnatomyMatchDebug(graph, regionId) {
  if (!graph || !regionId) {
    return {
      selectedRegionId: regionId || "",
      currentView: "",
      matchedAnatomyPathwaysCount: 0,
      candidates: [],
    };
  }

  const regionLeaves = getLeaves(graph, regionId) || {};
  const regionView = regionViewFromId(regionId) || regionLeaves.view || "";
  const regionPolygon = regionLeaves.polygon;
  const candidates = toNodeIdList(graph)
    .filter((nodeId) => nodeId.startsWith("pathway.anatomy."))
    .map((pathwayId) => {
      const leaves = getLeaves(graph, pathwayId) || {};
      const regions = leaves.regions;
      const regionsArray = normalizeRegionsLeaf(regions);
      const matchesView = !regionView || leaves.view === regionView;
      const matchesRegion =
        matchesView && pathwayMatchesRegion(leaves, regionId, regionPolygon);
      return {
        pathwayId,
        view: leaves.view || "",
        type: leaves.type || "",
        regionsType: typeof regions,
        isArray: Array.isArray(regions),
        firstTwo: regionsArray.slice(0, 2),
        matchesRegion,
      };
    });

  return {
    selectedRegionId: regionId,
    currentView: regionView,
    matchedAnatomyPathwaysCount: candidates.filter((candidate) => candidate.matchesRegion).length,
    candidates,
  };
}
