/** Turns a notch path back into a polygon, so tests can ask where the panel is. */
export type Point = [number, number];

export function panelPolygon(path: string): Point[] {
  const panel = path.slice(path.indexOf('Z') + 1);
  const points: Point[] = [];
  for (const [, cmd, args] of panel.matchAll(/([MLA])([^MLAZ]*)/g)) {
    const n = args.trim().split(/[\s,]+/).map(Number);
    if (cmd !== 'A') { points.push([n[0], n[1]]); continue; }
    const [x0, y0] = points[points.length - 1];
    const [r, , , , sweep, x1, y1] = n;
    if (r === 0) { points.push([x1, y1]); continue; }
    // Every arc is a quarter circle between an axis-aligned pair of tangents,
    // so its centre is one of the two other corners of the bounding square.
    const centre = ([[x1, y0], [x0, y1]] as Point[]).find(([cx, cy]) =>
      ((x0 - cx) * (y1 - cy) - (y0 - cy) * (x1 - cx) > 0) === (sweep === 1))!;
    const from = Math.atan2(y0 - centre[1], x0 - centre[0]);
    const turn = (sweep ? 1 : -1) * (Math.PI / 2);
    for (let i = 1; i <= 8; i++) {
      const t = from + (turn * i) / 8;
      points.push([centre[0] + r * Math.cos(t), centre[1] + r * Math.sin(t)]);
    }
  }
  return points;
}

export function contains(polygon: Point[], [x, y]: Point): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Shortest distance from a point to the outline. */
export function distance(polygon: Point[], [x, y]: Point): number {
  let best = Infinity;
  polygon.forEach(([x1, y1], i) => {
    const [x2, y2] = polygon[(i + 1) % polygon.length];
    const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(x - x1 - t * dx, y - y1 - t * dy));
  });
  return best;
}
