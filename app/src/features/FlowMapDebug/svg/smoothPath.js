export function catmullRomToBezierPath(points, tension = 0.5) {
  if (!Array.isArray(points) || points.length < 2) return "";

  const parsed = points
    .filter((point) => Array.isArray(point) && point.length >= 2)
    .map(([x, y]) => ({ x: Number(x), y: Number(y) }))
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));

  if (parsed.length < 2) return "";

  if (parsed.length === 2) {
    const [p0, p1] = parsed;
    return `M ${p0.x} ${p0.y} L ${p1.x} ${p1.y}`;
  }

  const safeTension = Number.isFinite(Number(tension)) ? Number(tension) : 0.5;
  let d = `M ${parsed[0].x} ${parsed[0].y}`;

  for (let i = 0; i < parsed.length - 1; i += 1) {
    const p0 = parsed[i - 1] || parsed[i];
    const p1 = parsed[i];
    const p2 = parsed[i + 1];
    const p3 = parsed[i + 2] || p2;

    const cp1x = p1.x + ((p2.x - p0.x) * safeTension) / 6;
    const cp1y = p1.y + ((p2.y - p0.y) * safeTension) / 6;
    const cp2x = p2.x - ((p3.x - p1.x) * safeTension) / 6;
    const cp2y = p2.y - ((p3.y - p1.y) * safeTension) / 6;

    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  return d;
}
