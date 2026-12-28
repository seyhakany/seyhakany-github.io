import { Color } from "three";
import { hash } from "../math";
import { STUDIO_Z } from "../stages";
import { TILE_COUNT, type Formation, type Tile } from "./types";

type Point = readonly [number, number];
type Shape = { points: Point[]; color: Color; depth: number };

export const sway = (time: number) => Math.sin(time * 0.35) * 0.32;

/** Turns a tile around the vertical axis of the studio. */
export function place(out: Tile, x: number, y: number, z: number, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  out.x = x * cos + z * sin;
  out.y = y;
  out.z = STUDIO_Z - x * sin + z * cos;
  out.turn = angle;
}

function paint(out: Tile, color: Color, glow = 0) {
  out.r = color.r;
  out.g = color.g;
  out.b = color.b;
  out.glow = glow;
}

/** Tiles that a logo does not need circle it on a tilted orbit. */
const restColor = new Color("#c6ccda");
export function rest(index: number, time: number, out: Tile) {
  const angle = hash(index) * Math.PI * 2 + time * 0.18;
  const radius = 4.5 + hash(index + 9000) * 0.5;
  place(out, Math.cos(angle) * radius, Math.cos(angle + 0.6) * 1.3, Math.sin(angle) * radius, 0);
  out.turn = hash(index + 500) * 3;
  out.width = 0.17;
  out.depth = 0.17;
  out.height = 0.17;
  paint(out, restColor);
}

/** Order of the frameworks in the content. */
const [REACT, VUE, ANGULAR] = [0, 1, 2];

/** Whole extra turns each ring makes per turn of the logo, so they line up again at the end. */
const RING_TURNS = [0, 1, -2];

const cyan = new Color("#58d3f7");
const NUCLEUS = 96;
const ORBIT = (TILE_COUNT - NUCLEUS) / 3;

/** The React atom, with tiles travelling along its three orbits. */
export const reactLogo: Formation = {
  surface: { kind: "wall", z: STUDIO_Z + 0.4 },
  sample(index, { time, spins }, out) {
    const spin = spins[REACT].angle;
    const angle = sway(time) + spin;
    if (index < NUCLEUS) {
      const t = (index + 0.5) / NUCLEUS;
      const latitude = Math.acos(1 - 2 * t);
      const longitude = Math.PI * (1 + Math.sqrt(5)) * index + time * 0.4;
      const radius = 0.72;
      place(
        out,
        Math.cos(longitude) * Math.sin(latitude) * radius,
        Math.cos(latitude) * radius,
        Math.sin(longitude) * Math.sin(latitude) * radius,
        angle,
      );
      out.width = 0.24;
      out.height = 0.24;
      out.depth = 0.24;
      paint(out, cyan, 0.35);
      return;
    }
    const orbit = Math.floor((index - NUCLEUS) / ORBIT);
    const step = (index - NUCLEUS) % ORBIT;
    const strand = step % 2;
    const turn = ((step - strand) / ORBIT) * Math.PI * 2 + time * 0.3;
    const tilt = (orbit * Math.PI) / 3;
    const x = Math.cos(turn) * (3.9 + strand * 0.22);
    const y = Math.sin(turn) * (1.42 + strand * 0.22);
    place(
      out,
      x * Math.cos(tilt) - y * Math.sin(tilt),
      x * Math.sin(tilt) + y * Math.cos(tilt),
      Math.sin(turn * 2 + orbit) * 0.35,
      angle + spin * RING_TURNS[orbit],
    );
    out.width = 0.2;
    out.height = 0.2;
    out.depth = 0.26;
    paint(out, cyan, 0.12);
  },
};

export function insidePolygon(x: number, y: number, points: readonly Point[]) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Fills layered shapes with as many tiles as are available. Later shapes sit on top
 * of earlier ones, and a shape with no depth cuts a vortex. Coordinates are in the logo's own units, with y pointing down.
 */
export function fillShapes(shapes: Shape[], width: number, height: number) {
  const collect = (cell: number) => {
    const cells: { x: number; y: number; shape: Shape }[] = [];
    const columns = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = width / 2 + (column - (columns - 1) / 2) * cell;
        const y = height / 2 + (row - (rows - 1) / 2) * cell;
        const shape = shapes.findLast(({ points }) => insidePolygon(x, y, points));
        if (shape && shape.depth > 0) cells.push({ x: x - width / 2, y: height / 2 - y, shape });
      }
    }
    return cells;
  };
  let cell = Math.sqrt((width * height) / TILE_COUNT) * 0.5;
  let cells = collect(cell);
  while (cells.length > TILE_COUNT) {
    cell *= 1.01;
    cells = collect(cell);
  }
  return { cell, cells };
}

function flatLogo(skill: number, shapes: Shape[], width: number, height: number, worldHeight: number): Formation {
  const { cell, cells } = fillShapes(shapes, width, height);
  const scale = worldHeight / height;
  return {
    surface: { kind: "wall", z: STUDIO_Z + 0.5 },
    sample(index, { time, spins }, out) {
      const tile = cells[index];
      if (!tile) {
        rest(index, time, out);
        return;
      }
      const { shape } = tile;
      place(out, tile.x * scale, tile.y * scale, shape.depth / 2, sway(time) + spins[skill].angle);
      out.width = cell * scale * 0.95;
      out.height = cell * scale * 0.95;
      out.depth = shape.depth;
      paint(out, shape.color);
    },
  };
}

export const vueLogo = flatLogo(
  VUE,
  [
    { points: [[0, 0], [262, 0], [131, 227]], color: new Color("#42b883"), depth: 0.5 },
    { points: [[52, 0], [210, 0], [131, 136]], color: new Color("#4a6a96"), depth: 0.95 },
    { points: [[101, 0], [161, 0], [131, 52]], color: new Color(), depth: 0 },
  ],
  262,
  227,
  6.2,
);

const shield: Point[] = [[94, 0], [187, 33], [173, 156], [94, 200], [14, 156], [0, 33]];
export const angularLogo = flatLogo(
  ANGULAR,
  [
    { points: shield, color: new Color("#dd0031"), depth: 0.5 },
    { points: [[94, 22], [152, 153], [130, 153], [118, 124], [69, 124], [57, 153], [35, 153]], color: new Color("#ffffff"), depth: 0.95 },
    { points: [[94, 64], [111, 105], [77, 105]], color: new Color("#dd0031"), depth: 0.5 },
  ],
  187,
  200,
  6.8,
);
