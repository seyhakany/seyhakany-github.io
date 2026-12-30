import { clamp, hash } from "../math";

/** How long the wave takes to cross the page, in milliseconds. */
export const SPLASH_MS = 1600;
/** The page is always this tall in the scene, whatever the size of the screen. */
export const VIEW_HEIGHT = 1000;
/** The share of the time that one cube spends in the air. */
const FLIGHT = 0.32;
/** Cubes are about this wide on a phone, in pixels, and there are never many more than this. */
const SMALLEST = 24;
const MOST_CUBES = 1300;

type Point = { x: number; y: number };

export type Cube = {
  column: number;
  row: number;
  /** The middle of the cube's place on the page, in pixels. */
  x: number;
  y: number;
  /** How far it is from the button, from 0 to 1. The wave reaches it that much later. */
  away: number;
  /** The direction it tips in, straight away from the button. */
  axis: Point;
  luck: number;
  twist: number;
};

export type SplashGrid = { columns: number; rows: number; width: number; height: number; cubes: Cube[] };

/** Divides the page into places that are nearly square, each with a cube of its own. */
export function createGrid(pageWidth: number, pageHeight: number, from: Point): SplashGrid {
  const size = Math.max(SMALLEST, Math.sqrt((pageWidth * pageHeight) / MOST_CUBES));
  const columns = Math.max(1, Math.round(pageWidth / size));
  const rows = Math.max(1, Math.round(pageHeight / size));
  const width = pageWidth / columns;
  const height = pageHeight / rows;
  const farthest = Math.hypot(Math.max(from.x, pageWidth - from.x), Math.max(from.y, pageHeight - from.y));
  const cubes = Array.from({ length: columns * rows }, (_, index): Cube => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = (column + 0.5) * width;
    const y = (row + 0.5) * height;
    const distance = Math.hypot(x - from.x, y - from.y);
    return {
      column,
      row,
      x,
      y,
      away: distance / farthest,
      axis: distance < 1 ? { x: 1, y: 0 } : { x: (from.y - y) / distance, y: (from.x - x) / distance },
      luck: hash(index * 31 + 11),
      twist: hash(index * 47 + 5),
    };
  });
  return { columns, rows, width, height, cubes };
}

/** How far a cube is on its flight, from 0 to 1, when the wave has crossed a share `t` of the page. */
export const flightAt = (t: number, { away }: Cube) => clamp((t - away * (1 - FLIGHT)) / FLIGHT);

export type CubePose = {
  /** How far it is above the page, with the page `VIEW_HEIGHT` tall. */
  height: number;
  /** Radians around the cube's axis, then around the line of sight. */
  tip: number;
  spin: number;
  /** 1 fills its place on the page. */
  scale: number;
};

/**
 * A cube thrown towards the visitor. Half way through it is upright, full size and level, so it
 * hides its place on the page completely. That is when the theme changes there.
 */
export function throwCube(flight: number, size: number, { luck, twist }: Cube): CubePose {
  const before = 2 * flight - 1;
  const grown = clamp(Math.min(flight, 1 - flight) / 0.22);
  return {
    height: Math.max(0, Math.sin(Math.PI * flight)) ** 1.3 * size * 8 * (0.35 + luck * 0.95),
    tip: -before * Math.PI * (twist > 0.5 ? 2 : 1),
    spin: before * (luck - 0.5) * 4,
    scale: (1 - (1 - grown) ** 2) * 1.02,
  };
}

/** Beyond the edges, for browser bars and scroll bars that belong to the picture of the page. */
const MARGIN = 400;

/** The part of the page that has changed, as an SVG path. `offset` is where the page starts in the picture. */
export function changedPath({ columns, rows, width, height, cubes }: SplashGrid, t: number, offset: Point) {
  let path = "M0 0h0v0z";
  for (let row = 0; row < rows; row += 1) {
    const top = offset.y + row * height - (row === 0 ? MARGIN : 0);
    // Half a pixel more hides the seams between rows.
    const bottom = offset.y + (row + 1) * height + (row === rows - 1 ? MARGIN : 0.5);
    let start = -1;
    for (let column = 0; column <= columns; column += 1) {
      const changed = column < columns && flightAt(t, cubes[row * columns + column]) >= 0.5;
      if (changed && start < 0) start = column;
      if (changed || start < 0) continue;
      const left = offset.x + start * width - (start === 0 ? MARGIN : 0);
      const right = offset.x + column * width + (column === columns ? MARGIN : 0);
      path += `M${left.toFixed(1)} ${top.toFixed(1)}H${right.toFixed(1)}V${bottom.toFixed(1)}H${left.toFixed(1)}z`;
      start = -1;
    }
  }
  return path;
}
