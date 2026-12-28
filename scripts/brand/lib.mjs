/**
 * The one source of the SK identity. Every logo file, raster and 3D model is
 * generated from src/components/brand/geometry.json through these helpers, so
 * the variations cannot drift apart.
 */
import { readFileSync } from "node:fs";

export const geometry = JSON.parse(
  readFileSync(new URL("../../src/components/brand/geometry.json", import.meta.url), "utf8"),
);

export const color = {
  purple: "#7038F5",
  blue: "#2F6BFF",
  cyan: "#22D3EE",
  silver: "#C6CCDA",
  white: "#FFFFFF",
  midnight: "#070A20",
  black: "#000000",
};

const n = (v) => String(Number(v.toFixed(2)));

export const polygon = (points, dx = 0, dy = 0) =>
  `M${points.map(([x, y]) => `${n(x + dx)} ${n(y + dy)}`).join("L")}Z`;

export const markPath = (dx = 0, dy = 0) =>
  polygon(geometry.s, dx, dy) + polygon(geometry.k, dx, dy);

/* The orbit is an ellipse behind the mark, drawn as two arcs that stop short
   of the letters. The letters themselves are never cut. */
const ORBIT = { cx: 47, cy: 32, rx: 74, ry: 33, tilt: -28, stroke: 4, gap: 5, node: 6, nodeAt: -24 };

function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const vx = bx - ax;
  const vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - ax - t * vx, py - ay - t * vy);
}

function orbitPoint(deg, inset) {
  const { cx, cy, rx, ry, tilt } = ORBIT;
  const a = (deg * Math.PI) / 180;
  const r = (tilt * Math.PI) / 180;
  const x = (rx - inset) * Math.cos(a);
  const y = (ry - inset) * Math.sin(a);
  return [cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)];
}

/** Longest runs of the ellipse that clear the mark and the node. */
function orbitArcs() {
  const { stroke, gap, node, nodeAt } = ORBIT;
  const hub = orbitPoint(nodeAt, stroke / 2);
  const outlines = [geometry.s, geometry.k];
  const step = 0.5;
  const clear = (deg) => {
    const p = orbitPoint(deg, stroke / 2);
    if (Math.hypot(p[0] - hub[0], p[1] - hub[1]) < node + gap - 1) return false;
    return outlines.every((o) =>
      o.every((a, i) => segmentDistance(p, a, o[(i + 1) % o.length]) >= stroke / 2 + gap),
    );
  };
  const arcs = [];
  let start = null;
  let from = 0;
  while (clear(from)) from += step;
  for (let d = from; d <= from + 360; d += step) {
    if (clear(d)) start ??= d;
    else if (start !== null) {
      if (d - start > 14) arcs.push([start, d - step]);
      start = null;
    }
  }
  return { arcs, hub };
}

export function orbitPath(dx = 0, dy = 0) {
  const { rx, ry, tilt, stroke, node } = ORBIT;
  const { arcs, hub } = orbitArcs();
  const at = (deg, inset) => {
    const [x, y] = orbitPoint(deg, inset);
    return `${n(x + dx)} ${n(y + dy)}`;
  };
  const ring = arcs
    .map(([a, b]) => {
      const large = b - a > 180 ? 1 : 0;
      return (
        `M${at(a, 0)}A${rx} ${ry} ${tilt} ${large} 1 ${at(b, 0)}` +
        `L${at(b, stroke)}A${rx - stroke} ${ry - stroke} ${tilt} ${large} 0 ${at(a, stroke)}Z`
      );
    })
    .join("");
  const [hx, hy] = [hub[0] + dx, hub[1] + dy];
  return { ring, node: { cx: Number(n(hx)), cy: Number(n(hy)), r: node } };
}

/** Bounding box of the orbit version, padded to whole units. */
export const orbitBox = (() => {
  const xs = [];
  const ys = [];
  for (let d = 0; d < 360; d += 1) {
    const [x, y] = orbitPoint(d, 0);
    xs.push(x);
    ys.push(y);
  }
  const { hub } = orbitArcs();
  ys.push(hub[1] - ORBIT.node);
  xs.push(hub[0] + ORBIT.node);
  const x = Math.floor(Math.min(...xs));
  const y = Math.floor(Math.min(...ys));
  return { x, y, width: Math.ceil(Math.max(...xs)) - x, height: Math.ceil(Math.max(...ys)) - y };
})();
