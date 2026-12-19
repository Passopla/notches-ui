/**
 * Pure geometry for a "dodging" frame: an outline whose inner panel edge curves
 * around the controls sitting in the frame. No DOM, no framework.
 *
 * Each edge is handled in its own local coordinates: `u` runs along the edge in
 * the clockwise travel direction, `v` is the depth into the box. Converting back
 * is a pure rotation per edge, so arc sweep flags are the same on every edge.
 */

/** A control's box, in the same coordinates as the frame. A DOMRect fits. */
export interface ControlRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /**
   * The control's own corner radii: top left, top right, bottom right, bottom
   * left. The notch curves around each at that radius plus the gap, so the space
   * between them stays even. Leave one out and that corner uses `radius`.
   */
  corners?: readonly (number | undefined)[];
}

export interface NotchOptions {
  /** Frame thickness where there is no control. */
  frame?: number;
  /** Clearance between a control and the panel edge. */
  gap?: number;
  /** Radius of the panel's own corners, and of the curves leading into a notch. */
  radius?: number;
}

export const NOTCH_SIZES = {
  wide: { frame: 10, gap: 8, radius: 22 },
  phone: { frame: 6, gap: 5, radius: 22 },
} as const satisfies Record<string, Required<NotchOptions>>;

/** A stretch of one edge, from u0 to u1, cut to depth v. */
interface Span {
  u0: number;
  u1: number;
  v: number;
  /** Radius of the notch's inner corner at u0 and at u1, if a control sets it. */
  r0?: number;
  r1?: number;
}

/** Which of a control's corners sit at the u0 and u1 ends of a notch in each edge. */
const innerCorners = [[3, 2], [0, 3], [1, 0], [2, 1]] as const;

const next = (e: number) => (e + 1) % 4;
const prev = (e: number) => (e + 3) % 4;

/** Piecewise depth along one edge, covering [0, len]. */
function toSegments(len: number, notches: Span[], frame: number, radius: number): Span[] {
  // Two notches too close to round off between would leave a sliver of panel
  // poking up between them: bridge the gap at the shallower of the two depths.
  const sorted = [...notches].sort((a, b) => a.u0 - b.u0);
  const all = [...notches];
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1], b = sorted[i];
    if (b.u0 > a.u1 && b.u0 - a.u1 < radius * 2) {
      all.push({ u0: a.u1, u1: b.u0, v: Math.min(a.v, b.v) });
    }
  }

  const clamp = (u: number) => Math.max(0, Math.min(len, u));
  const stops = [...new Set([0, len, ...all.flatMap((n) => [clamp(n.u0), clamp(n.u1)])])]
    .sort((a, b) => a - b);

  const segments: Span[] = [];
  for (let i = 1; i < stops.length; i++) {
    const u0 = stops[i - 1], u1 = stops[i];
    if (u1 - u0 < 0.5) continue;
    const mid = (u0 + u1) / 2;
    let deepest: Span = { u0: 0, u1: len, v: frame };
    for (const n of all) if (mid > n.u0 && mid < n.u1 && n.v > deepest.v) deepest = n;
    const { v } = deepest;
    // A corner only belongs to the control if this stretch really ends with it.
    const r0 = Math.abs(deepest.u0 - u0) < 0.5 ? deepest.r0 : undefined;
    const r1 = Math.abs(deepest.u1 - u1) < 0.5 ? deepest.r1 : undefined;
    const last = segments[segments.length - 1];
    if (last && Math.abs(last.v - v) < 0.5) Object.assign(last, { u1, r1 });
    else segments.push({ u0, u1, v, r0, r1 });
  }
  return segments;
}

/** The whole box with a panel shape cut out of it. Fill it with `evenodd`. */
export const cutOut = (panel: string, width: number, height: number) =>
  `M0,0 H${width} V${height} H0 Z ${panel}`;

/**
 * Returns the frame as an SVG path: the whole width x height box minus the panel
 * shape. Draw it with `fill-rule="evenodd"`.
 *
 * Returns `null` when the controls leave no room for a panel (or the box has no
 * size yet), so a caller can keep its last good frame.
 */
export function buildNotchPath(
  width: number,
  height: number,
  controls: readonly ControlRect[],
  options?: NotchOptions,
): string | null {
  const panel = buildPanelPath(width, height, controls, options);
  return panel && cutOut(panel, width, height);
}

/** Like `buildNotchPath`, but returns only the panel shape. Use it to clip. */
export function buildPanelPath(
  width: number,
  height: number,
  controls: readonly ControlRect[],
  options: NotchOptions = {},
): string | null {
  const { frame, gap, radius } = { ...NOTCH_SIZES.wide, ...options };

  const edges: { len: number; at: (u: number, v: number) => [number, number] }[] = [
    { len: width, at: (u, v) => [u, v] },                   // top, left to right
    { len: height, at: (u, v) => [width - v, u] },          // right, top to bottom
    { len: width, at: (u, v) => [width - u, height - v] },  // bottom, right to left
    { len: height, at: (u, v) => [v, height - u] },         // left, bottom to top
  ];

  const notches: Span[][] = [[], [], [], []];
  for (const c of controls) {
    if (c.right - c.left < 1 || c.bottom - c.top < 1) continue; // hidden
    // Cut into whichever edge needs the shallowest notch. Plain nearest-edge
    // ties on a full-width bottom bar and can cut the whole panel away.
    const depths = [c.bottom, width - c.left, height - c.top, c.right];
    const e = depths.indexOf(Math.min(...depths));
    const [start, end] = [
      [c.left, c.right],
      [c.top, c.bottom],
      [width - c.right, width - c.left],
      [height - c.bottom, height - c.top],
    ][e];
    const len = edges[e].len;
    let u0 = start - gap, u1 = end + gap;
    // A notch close to a corner swallows it, so the corner itself is cut away.
    if (u0 < frame + radius * 2) u0 = -1;
    if (u1 > len - frame - radius * 2) u1 = len + 1;
    const inner = (corner: number) => {
      const r = c.corners?.[corner];
      return r === undefined ? undefined : Math.min(r, (c.right - c.left) / 2, (c.bottom - c.top) / 2) + gap;
    };
    notches[e].push({ u0, u1, v: depths[e] + gap, r0: inner(innerCorners[e][0]), r1: inner(innerCorners[e][1]) });
  }

  // A notch that stops short of a corner the neighbouring edge already cuts deep
  // would leave the panel corner wedged between them. Swallow that corner too.
  const cornerDepth = (e: number, atEnd: boolean) => Math.max(frame, ...notches[e]
    .filter((n) => (atEnd ? n.u1 > edges[e].len : n.u0 < 0)).map((n) => n.v));
  notches.forEach((list, e) => {
    const len = edges[e].len;
    for (const n of list) {
      if (n.u0 >= 0 && n.u0 < cornerDepth(prev(e), true) + radius * 2) n.u0 = -1;
      if (n.u1 <= len && n.u1 > len - cornerDepth(next(e), false) - radius * 2) n.u1 = len + 1;
    }
  });

  // A corner notch that barely pokes past the neighbour's corner strip is folded
  // into that strip, so the panel edge runs straight instead of leaving a sliver.
  notches.forEach((list, e) => {
    const len = edges[e].len;
    notches[e] = list.filter((n) => {
      const strip = n.u0 < 0 ? notches[prev(e)].find((k) => k.u1 > edges[prev(e)].len)
        : n.u1 > len ? notches[next(e)].find((k) => k.u0 < 0)
        : undefined;
      const reach = n.u0 < 0 ? n.u1 : len - n.u0;
      if (!strip || reach >= strip.v + radius * 2) return true;
      strip.v = Math.max(strip.v, reach);
      return false;
    });
  });

  const segments = edges.map((edge, e) => toSegments(edge.len, notches[e], frame, radius));
  if (segments.some((s) => s.length === 0)) return null;

  // Each edge runs between the corners its neighbours' depths make.
  const runs = segments.map((list, e) => {
    const lo = segments[prev(e)].at(-1)!.v;
    const hi = edges[e].len - segments[next(e)][0].v;
    if (hi - lo < 1) return []; // opposite notches meet: the panel would turn inside out
    return list
      .filter((s) => s.u1 > lo + 0.5 && s.u0 < hi - 0.5)
      .map((s) => ({ ...s, u0: Math.max(lo, s.u0), u1: Math.min(hi, s.u1) }));
  });
  if (runs.some((r) => r.length === 0)) return null;

  const round = (n: number) => Math.round(n * 10) / 10;
  const point = (e: number, u: number, v: number) => edges[e].at(u, v).map(round).join(',');
  const half = (s: Span) => (s.u1 - s.u0) / 2;
  /** Radius of the panel corner at the end of edge e. */
  const cornerRadius = (e: number) =>
    Math.max(0, Math.min(radius, half(runs[e].at(-1)!), half(runs[next(e)][0])));

  let d = `M${point(0, runs[0][0].u0 + cornerRadius(3), runs[0][0].v)}`;
  for (let e = 0; e < 4; e++) {
    const run = runs[e];
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i], u = b.u0;
      const deeper = b.v > a.v, depth = Math.abs(b.v - a.v);
      /** The curve leading into the notch. */
      const outer = Math.max(0, Math.min(radius, depth / 2, half(a), half(b)));
      // The inner corner follows the control, as far as the notch has room for it:
      // up to the panel corner if the notch runs into one, else up to its middle.
      const deep = deeper ? b : a;
      const wanted = deeper ? b.r0 : a.r1;
      const room = deeper && i === run.length - 1 ? deep.u1 - deep.u0 - cornerRadius(e)
        : !deeper && i === 1 ? deep.u1 - deep.u0 - cornerRadius(prev(e))
        : half(deep);
      const inner = wanted === undefined ? outer : Math.max(0, Math.min(wanted, depth - outer, room));
      const [ra, rb] = deeper ? [outer, inner] : [inner, outer];
      const dir = Math.sign(b.v - a.v);
      d += ` L${point(e, u - ra, a.v)} A${ra},${ra} 0 0 ${deeper ? 1 : 0} ${point(e, u, a.v + dir * ra)}`;
      d += ` L${point(e, u, b.v - dir * rb)} A${rb},${rb} 0 0 ${deeper ? 0 : 1} ${point(e, u + rb, b.v)}`;
    }
    const c = cornerRadius(e), end = run.at(-1)!, start = runs[next(e)][0];
    d += ` L${point(e, end.u1 - c, end.v)} A${c},${c} 0 0 1 ${point(next(e), start.u0 + c, start.v)}`;
  }
  return `${d} Z`;
}
