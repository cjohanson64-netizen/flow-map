import { getLeaf } from "../tat/tatAdapter.js";
import { pointInPolygon, polylineIntersectsPolygon } from "./geometryUtils.js";

function listNodeIds(graph) {
  if (!graph?.nodes) return [];
  if (Array.isArray(graph.nodes)) return graph.nodes.filter((id) => typeof id === "string");
  if (graph.nodes instanceof Set) return [...graph.nodes].filter((id) => typeof id === "string");
  return [];
}

function getBud(graph, nodeId, key) {
  return (graph?.edges ?? []).find(
    (edge) => edge?.kind === "bud" && edge?.from === nodeId && edge?.key === key,
  )?.value;
}

function viewFromRegionId(regionId) {
  if (typeof regionId !== "string") return "";
  if (regionId.startsWith("region.front.")) return "front";
  if (regionId.startsWith("region.back.")) return "back";
  return "";
}

function titleFromPathwayId(pathwayId) {
  const tail = String(pathwayId || "").split(".").pop() || pathwayId || "";
  return tail
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

function toDisplayOrgan(organ) {
  return String(organ || "").replace(/_/g, " ");
}

export function getEnergeticConnections(graph, selectedRegionId) {
  const polygon = getLeaf(graph, selectedRegionId, "polygon");
  if (!Array.isArray(polygon) || polygon.length < 3) {
    return { chakras: [], meridians: [], prompts: [] };
  }

  const nodeIds = listNodeIds(graph);
  const regionView = viewFromRegionId(selectedRegionId);

  const chakras = nodeIds
    .filter((id) => id.startsWith("pathway.chakra7."))
    .map((id) => ({
      id,
      type: getLeaf(graph, id, "type"),
      view: getLeaf(graph, id, "view"),
      geometry: getLeaf(graph, id, "geometry"),
      color: getLeaf(graph, id, "color") || "#999",
      index: getBud(graph, id, "index"),
      name: getLeaf(graph, id, "name") || titleFromPathwayId(id),
    }))
    .filter((item) => item.type === "point")
    .filter((item) => !regionView || !item.view || item.view === regionView)
    .filter((item) => pointInPolygon(item.geometry, polygon))
    .sort((a, b) => (Number(a.index) || 99) - (Number(b.index) || 99));

  const meridians = nodeIds
    .filter((id) => id.startsWith("pathway.tcm."))
    .map((id) => ({
      id,
      type: getLeaf(graph, id, "type"),
      view: getLeaf(graph, id, "view"),
      geometry: getLeaf(graph, id, "geometry"),
      element: getBud(graph, id, "element") || "",
      organPair: getBud(graph, id, "organ_pair"),
      name: getLeaf(graph, id, "name") || titleFromPathwayId(id),
    }))
    .filter((item) => item.type === "line")
    .filter((item) => !regionView || !item.view || item.view === regionView)
    .filter((item) => polylineIntersectsPolygon(item.geometry, polygon))
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));

  const prompts = [];
  for (const chakra of chakras) {
    prompts.push(`What do you notice around your ${chakra.name}?`);
    if (prompts.length >= 3) break;
  }
  for (const meridian of meridians) {
    if (prompts.length >= 3) break;
    const organ = Array.isArray(meridian.organPair) ? meridian.organPair[0] : "";
    prompts.push(`How does this area relate to your ${toDisplayOrgan(organ || meridian.name)} energy?`);
  }

  return { chakras, meridians, prompts: prompts.slice(0, 3) };
}
