import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = '/Users/cjohanson/Desktop/TryAngleTree Stuff/Projects/flow-map';
const APP = path.join(ROOT, 'app');
const CANONICAL_FILES = [
  path.join(APP, 'src/tat/flowmap/canonical/body.front.tat'),
  path.join(APP, 'src/tat/flowmap/canonical/body.back.tat'),
];
const OVERLAYS_DIR = path.join(APP, 'src/tat/flowmap/overlays');
const BODY_MAP_CANVAS = path.join(APP, 'src/features/FlowMapDebug/components/BodyMapCanvas.jsx');

function getOldViewBox() {
  return fs.readFile(BODY_MAP_CANVAS, 'utf8').then((src) => {
    const w = src.match(/const\s+VIEW_W\s*=\s*(\d+(?:\.\d+)?)/);
    const h = src.match(/const\s+VIEW_H\s*=\s*(\d+(?:\.\d+)?)/);
    if (!w || !h) throw new Error('Could not detect VIEW_W / VIEW_H in BodyMapCanvas.jsx');
    return { oldW: Number(w[1]), oldH: Number(h[1]) };
  });
}

function isNumberArray(value) {
  return Array.isArray(value) && value.every((n) => typeof n === 'number' && Number.isFinite(n));
}

function isPoint(value) {
  return isNumberArray(value) && value.length >= 2;
}

function convertCoords(value, sx, sy) {
  if (Array.isArray(value)) {
    if (isPoint(value)) {
      const out = [...value];
      out[0] = Math.round(out[0] * sx);
      out[1] = Math.round(out[1] * sy);
      return out;
    }
    return value.map((v) => convertCoords(v, sx, sy));
  }
  return value;
}

function parseLiteral(literal) {
  return Function(`"use strict"; return (${literal});`)();
}

function stringifyLiteral(value) {
  return JSON.stringify(value);
}

function classifyGeometry(value) {
  if (isPoint(value)) return 'point';
  if (Array.isArray(value) && value.every((v) => Array.isArray(v))) return 'line';
  return 'other';
}

function rewriteFile(content, sx, sy) {
  let polygons = 0;
  let points = 0;
  let lines = 0;

  const rewritten = content.replace(
    /(graft\.leaf\s+[^\n]*\.(polygon|geometry)\s*=\s*)([\s\S]*?)(?=\n(?:graft\.|node\s|#)|\s*$)/g,
    (full, prefix, key, rawLiteral) => {
      const literal = String(rawLiteral).trim();
      if (!literal.startsWith('[')) return full;

      let parsed;
      try {
        parsed = parseLiteral(literal);
      } catch {
        return full;
      }

      const converted = convertCoords(parsed, sx, sy);

      if (key === 'polygon') {
        polygons += 1;
      } else if (key === 'geometry') {
        const kind = classifyGeometry(parsed);
        if (kind === 'point') points += 1;
        if (kind === 'line') lines += 1;
      }

      return `${prefix}${stringifyLiteral(converted)}`;
    },
  );

  return { rewritten, polygons, points, lines };
}

async function collectOverlayFiles() {
  const entries = await fs.readdir(OVERLAYS_DIR, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.tat')) continue;
    const filePath = path.join(OVERLAYS_DIR, entry.name);
    const content = await fs.readFile(filePath, 'utf8');
    if (/\.polygon\s*=|\.geometry\s*=/.test(content)) files.push(filePath);
  }

  return files;
}

async function main() {
  const { oldW, oldH } = await getOldViewBox();
  const NEW_W = 192;
  const NEW_H = 720;
  const sx = NEW_W / oldW;
  const sy = NEW_H / oldH;

  const overlayFiles = await collectOverlayFiles();
  const files = [...CANONICAL_FILES, ...overlayFiles];

  let totalPolygons = 0;
  let totalPoints = 0;
  let totalLines = 0;

  for (const filePath of files) {
    const before = await fs.readFile(filePath, 'utf8');
    const { rewritten, polygons, points, lines } = rewriteFile(before, sx, sy);
    await fs.writeFile(filePath, rewritten, 'utf8');

    totalPolygons += polygons;
    totalPoints += points;
    totalLines += lines;

    console.log(`updated: ${path.relative(ROOT, filePath)}`);
    console.log(`  polygons: ${polygons}`);
    console.log(`  point geometries: ${points}`);
    console.log(`  line geometries: ${lines}`);
  }

  console.log('---');
  console.log(`scale old(${oldW}x${oldH}) -> new(${NEW_W}x${NEW_H})`);
  console.log(`sx=${sx} sy=${sy}`);
  console.log(`total polygons converted: ${totalPolygons}`);
  console.log(`total point geometries converted: ${totalPoints}`);
  console.log(`total line geometries converted: ${totalLines}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
