function asPoint(point) {
  if (!Array.isArray(point) || point.length < 2) return null;
  const x = Number(point[0]);
  const y = Number(point[1]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [x, y];
}

function normalizePolygon(polygon) {
  if (!Array.isArray(polygon)) return [];
  return polygon.map(asPoint).filter(Boolean);
}

function normalizePolyline(polyline) {
  if (!Array.isArray(polyline)) return [];
  return polyline.map(asPoint).filter(Boolean);
}

function pointInPolygon(point, polygon) {
  const p = asPoint(point);
  const poly = normalizePolygon(polygon);
  if (!p || poly.length < 3) return false;

  const x = p[0];
  const y = p[1];
  let inside = false;

  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];

    const intersects =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / ((yj - yi) || Number.EPSILON) + xi;

    if (intersects) inside = !inside;
  }

  return inside;
}

function orient(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function onSegment(a, b, p) {
  const minX = Math.min(a[0], b[0]);
  const maxX = Math.max(a[0], b[0]);
  const minY = Math.min(a[1], b[1]);
  const maxY = Math.max(a[1], b[1]);

  return p[0] >= minX && p[0] <= maxX && p[1] >= minY && p[1] <= maxY;
}

function segmentsIntersect(a, b, c, d) {
  const p1 = asPoint(a);
  const p2 = asPoint(b);
  const p3 = asPoint(c);
  const p4 = asPoint(d);
  if (!p1 || !p2 || !p3 || !p4) return false;

  const o1 = orient(p1, p2, p3);
  const o2 = orient(p1, p2, p4);
  const o3 = orient(p3, p4, p1);
  const o4 = orient(p3, p4, p2);

  if ((o1 > 0 && o2 < 0 || o1 < 0 && o2 > 0) && (o3 > 0 && o4 < 0 || o3 < 0 && o4 > 0)) {
    return true;
  }

  if (o1 === 0 && onSegment(p1, p2, p3)) return true;
  if (o2 === 0 && onSegment(p1, p2, p4)) return true;
  if (o3 === 0 && onSegment(p3, p4, p1)) return true;
  if (o4 === 0 && onSegment(p3, p4, p2)) return true;

  return false;
}

function polylineIntersectsPolygon(polyline, polygon) {
  const line = normalizePolyline(polyline);
  const poly = normalizePolygon(polygon);

  if (line.length < 2 || poly.length < 3) return false;

  for (const point of line) {
    if (pointInPolygon(point, poly)) return true;
  }

  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];

    for (let j = 0; j < poly.length; j++) {
      const c = poly[j];
      const d = poly[(j + 1) % poly.length];
      if (segmentsIntersect(a, b, c, d)) return true;
    }
  }

  return false;
}

export { pointInPolygon, polylineIntersectsPolygon, segmentsIntersect };
