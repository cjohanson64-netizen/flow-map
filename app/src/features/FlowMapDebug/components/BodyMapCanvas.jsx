import { getLeaf } from "../tat/tatAdapter.js";
import frontSilhouetteUrl from "../../../assets/body/front.svg";
import backSilhouetteUrl from "../../../assets/body/back.svg";
import meridiansOverlayUrl from "../../../assets/12-meridians.svg";
import { catmullRomClosedToBezierPath } from "../svg/smoothClosedPath.js";
import { useMemo, useState } from "react";
import "./BodyMapCanvas.css";

function isValidPolygon(poly) {
  return (
    Array.isArray(poly) &&
    poly.length >= 3 &&
    poly.every(
      (point) =>
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(Number(point[0])) &&
        Number.isFinite(Number(point[1])),
    )
  );
}

function toPoints(poly) {
  return poly.map((point) => `${Number(point[0])},${Number(point[1])}`).join(" ");
}

const CENTER_X = 96;
const SCALE_X = 1.6;

function scalePolygonX(points) {
  return points.map(([x, y]) => {
    const dx = Number(x) - CENTER_X;
    return [CENTER_X + dx * SCALE_X, Number(y)];
  });
}

function projectPoint(point) {
  if (!Array.isArray(point) || point.length < 2) return [0, 0];
  const x = Number(point[0]);
  const y = Number(point[1]);
  const dx = x - CENTER_X;
  return [CENTER_X + dx * SCALE_X, y];
}

function projectPoints(points) {
  return points.map(projectPoint);
}

function chakraGradientId(pathwayId) {
  return `chakraGlow-${String(pathwayId || "unknown").replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function getPolygonZIndex(regionId) {
  if (!regionId) return 0;
  if (regionId.includes("Shoulder") || regionId.includes("UpperArm")) return 30;
  if (
    regionId.includes(".chest") ||
    regionId.includes(".upperBack") ||
    regionId.includes(".midBack") ||
    regionId.includes(".lowerBack")
  ) {
    return 20;
  }
  return 10;
}

const POLYGON_TWEAK_DEFAULT = {
  scaleX: 1,
  scaleY: 1,
  offsetX: 0,
  offsetY: 0,
};

const POLYGON_TWEAKS = {
  // TODO tweak per polygon: scaleX, scaleY, offsetX, offsetY
  "region.front.head": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.neck": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.leftShoulder": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.rightShoulder": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.chest": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.upperAbdomen": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.lowerAbdomen": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.pelvis": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.leftUpperArm": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.rightUpperArm": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.leftThigh": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.rightThigh": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.leftKnee": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.rightKnee": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.leftLowerLeg": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.rightLowerLeg": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.leftAnkle": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.rightAnkle": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.leftFoot": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.front.rightFoot": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.head": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.neck": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.leftShoulder": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.rightShoulder": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.upperBack": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.midBack": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.lowerBack": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.sacrum": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.leftUpperArm": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.rightUpperArm": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.leftGlute": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.rightGlute": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.leftHamstring": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.rightHamstring": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.leftKnee": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.rightKnee": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.leftLowerLeg": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.rightLowerLeg": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.leftFoot": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
  "region.back.rightFoot": { scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 },
};



function transformRegionPolygon(poly, regionId) {
  const tweak = { ...POLYGON_TWEAK_DEFAULT, ...(POLYGON_TWEAKS[regionId] || {}) };
  const remapped = poly.map((point) => [Number(point[0]), Number(point[1])]);

  let centerX = 0;
  let centerY = 0;
  for (const [x, y] of remapped) {
    centerX += x;
    centerY += y;
  }
  centerX /= remapped.length;
  centerY /= remapped.length;

  return remapped.map(([x, y]) => [
    (x - centerX) * tweak.scaleX + centerX + tweak.offsetX,
    (y - centerY) * tweak.scaleY + centerY + tweak.offsetY,
  ]);
}

function isValidPoint(point) {
  return (
    Array.isArray(point) &&
    point.length >= 2 &&
    Number.isFinite(Number(point[0])) &&
    Number.isFinite(Number(point[1]))
  );
}

const PACK_LABELS = {
  "overlay.anatomy.systems": "Anatomy",
  "overlay.chakra.7classic": "Chakras",
  "overlay.tcm.meridians": "Meridians",
};
const VIEW_W = 192;
const VIEW_H = 720;
const POLYGON_WIDTH_SCALE = 1;
const SILHOUETTE_STYLE = { scale: 1, dx: 0, dy: 0, opacity: 0.4 };

export default function BodyMapCanvas({
  regions,
  graph,
  selectedId,
  onSelect,
  view,
  onViewChange,
  activePathways = [],
  enabledPacks = {},
  onTogglePack,
  showMeridiansOverlay = false,
  onToggleMeridiansOverlay = () => {},
}) {
  const silhouetteUrl = view === "back" ? backSilhouetteUrl : frontSilhouetteUrl;
  const [smoothRegions, setSmoothRegions] = useState(true);
  const sil = SILHOUETTE_STYLE;
  const filteredRegions = regions.filter((region) => region.side === view);
  const regionPolygons = filteredRegions
    .map((region) => ({ region, poly: getLeaf(graph, region.id, "polygon") }))
    .filter(({ poly }) => isValidPolygon(poly))
    .map(({ region, poly }) => {
      const transformedPoly = projectPoints(transformRegionPolygon(poly, region.id));
      return {
        region,
        transformedPoly,
        smoothPath: catmullRomClosedToBezierPath(transformedPoly, 0.6),
      };
    })
    .sort((a, b) => getPolygonZIndex(a.region.id) - getPolygonZIndex(b.region.id));

  const overlayEnabled = !!selectedId;

  const pathwaysForView = overlayEnabled
    ? activePathways.filter(
        (pathway) =>
          enabledPacks[pathway.packId] && (pathway.view === view || pathway.view === "both"),
      )
    : [];

  const chakraPoints = pathwaysForView.filter((pathway) => pathway.type === "point");
  const chakraRenderData = overlayEnabled
    ? chakraPoints
        .map((pathway) => {
          const point = pathway.geometry;
          if (!isValidPoint(point)) return null;
          const projectedPoint = projectPoint(point);
          const baseColor =
            pathway.color || getLeaf(graph, pathway.id, "color") || "#999";
          return {
            id: pathway.id,
            title: pathway.packName || pathway.packId || pathway.id,
            x: Number(projectedPoint[0]),
            y: Number(projectedPoint[1]),
            baseColor,
            gradientId: chakraGradientId(pathway.id),
          };
        })
        .filter(Boolean)
    : [];
  const polygonLayerTransform = "translate(0 0) scale(1)";

  return (
    <div className="body-map">
      <div className="body-map__header">Body Map</div>
      <div className="body-map__controls">
        <button
          type="button"
          onClick={() => onViewChange("front")}
          className={`body-map__toggle-btn${view === "front" ? " body-map__toggle-btn--active" : ""}`}
        >
          Front
        </button>
        <button
          type="button"
          onClick={() => onViewChange("back")}
          className={`body-map__toggle-btn${view === "back" ? " body-map__toggle-btn--active" : ""}`}
        >
          Back
        </button>
      </div>
      <div className="body-map__pack-controls">
        {Object.keys(PACK_LABELS).map((packId) => (
          <button
            key={packId}
            type="button"
            onClick={() =>
              packId === "overlay.tcm.meridians"
                ? onToggleMeridiansOverlay()
                : onTogglePack(packId)
            }
            className={`body-map__pack-btn ${
              (packId === "overlay.tcm.meridians" ? showMeridiansOverlay : enabledPacks[packId])
                ? "body-map__pack-btn--on"
                : "body-map__pack-btn--off"
            }`}
          >
            {PACK_LABELS[packId]}
          </button>
        ))}
      </div>
      <div className="body-map__canvas-wrap">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="body-map__svg"
          role="img"
          aria-label="FlowMap body map"
        >
          <defs>
            <radialGradient id="regionOverlayGradient" cx="50%" cy="50%" r="80%">
              <stop offset="0%" stopColor="#4dbb6f" stopOpacity="0.26" />
              <stop offset="80%" stopColor="#4dbb6f" stopOpacity="0" />
              <stop offset="100%" stopColor="#4dbb6f" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="regionOverlayGradientSelected" cx="50%" cy="50%" r="80%">
              <stop offset="0%" stopColor="#4dbb6f" stopOpacity="0.46" />
              <stop offset="80%" stopColor="#4dbb6f" stopOpacity="0" />
              <stop offset="100%" stopColor="#4dbb6f" stopOpacity="0" />
            </radialGradient>
            {chakraRenderData.map((chakra) => (
              <radialGradient key={chakra.gradientId} id={chakra.gradientId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={chakra.baseColor} stopOpacity="0.45" />
                <stop offset="60%" stopColor={chakra.baseColor} stopOpacity="0.25" />
                <stop offset="100%" stopColor={chakra.baseColor} stopOpacity="0" />
              </radialGradient>
            ))}
          </defs>
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="#fbfcff" />
          <g
            transform={`translate(${sil.dx} ${sil.dy}) scale(${sil.scale})`}
            pointerEvents="none"
            opacity={sil.opacity}
            filter="grayscale(1) brightness(0.4) contrast(1.05)"
          >
            <image
              href={silhouetteUrl}
              x="0"
              y="0"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
            />
          </g>
          {showMeridiansOverlay ? (
            <g
              transform={`translate(${sil.dx} ${sil.dy}) scale(${sil.scale})`}
              pointerEvents="none"
              opacity={0.9}
            >
              {view === "back" ? (
                <g transform={`translate(${VIEW_W} 0) scale(-1 1)`}>
                  <image
                    href={meridiansOverlayUrl}
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    preserveAspectRatio="none"
                  />
                </g>
              ) : (
                <image
                  href={meridiansOverlayUrl}
                  x="0"
                  y="0"
                  width="100%"
                  height="100%"
                  preserveAspectRatio="none"
                />
              )}
            </g>
          ) : null}
          <g
            transform={`translate(${VIEW_W / 2} 0) scale(${POLYGON_WIDTH_SCALE} 1) translate(${-VIEW_W / 2} 0)`}
          >
            <g transform={polygonLayerTransform}>
              {regionPolygons.map(({ region, transformedPoly, smoothPath }) => {
                return (
                  <g key={region.id}>
                    {smoothRegions && smoothPath ? (
                      <>
                        <path
                          d={smoothPath}
                          fill="transparent"
                          stroke="transparent"
                          className="body-map__region-hit"
                          pointerEvents="all"
                          onClick={() => onSelect(region.id)}
                        />
                        <path
                          d={smoothPath}
                          className="body-map__region"
                          pointerEvents="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <title>{region.name || region.id}</title>
                        </path>
                      </>
                    ) : (
                      <polygon
                        points={toPoints(transformedPoly)}
                        className="body-map__region"
                        onClick={() => onSelect(region.id)}
                      >
                        <title>{region.name || region.id}</title>
                      </polygon>
                    )}
                  </g>
                );
              })}
              {regionPolygons.map(({ region, transformedPoly, smoothPath }) => {
                if (region.id !== selectedId) return null;

                return (
                  <g key={`selected-${region.id}`}>
                    {smoothRegions && smoothPath ? (
                      <path
                        d={smoothPath}
                        className="body-map__region-selected"
                        pointerEvents="none"
                      >
                        <title>{region.name || region.id}</title>
                      </path>
                    ) : (
                      <polygon
                        points={toPoints(transformedPoly)}
                        className="body-map__region-selected"
                        pointerEvents="none"
                      >
                        <title>{region.name || region.id}</title>
                      </polygon>
                    )}
                  </g>
                );
              })}
            </g>
          </g>

          {overlayEnabled
            ? chakraRenderData.map((chakra) => (
                <g key={`point-${chakra.id}`}>
                  <circle
                    cx={chakra.x}
                    cy={chakra.y}
                    r={13.2}
                    fill={`url(#${chakra.gradientId})`}
                    pointerEvents="none"
                  />
                  <circle
                    cx={chakra.x}
                    cy={chakra.y}
                    r={6}
                    fill={chakra.baseColor}
                    stroke="#fff"
                    strokeWidth={1.5}
                    pointerEvents="none"
                  >
                    <title>{chakra.title}</title>
                  </circle>
                </g>
              ))
            : null}

        </svg>
      </div>
    </div>
  );
}
