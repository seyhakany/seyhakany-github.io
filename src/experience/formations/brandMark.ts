import { Color } from "three";
import geometry from "@/components/brand/geometry.json";
import { STUDIO_Z } from "../stages";
import { fillShapes, place, rest, sway } from "./logos";
import type { Formation } from "./types";

const WORLD_HEIGHT = 5.4;
const DEPTH = 0.8;
const scale = WORLD_HEIGHT / geometry.height;

const purple = new Color("#7038f5");
const blue = new Color("#2f6bff");
const cyan = new Color("#22d3ee");

const toShape = (outline: number[][]) => ({
  points: outline.map(([x, y]) => [x, y] as const),
  color: blue,
  depth: DEPTH,
});
const { cell, cells } = fillShapes(
  [toShape(geometry.s), toShape(geometry.k)],
  geometry.width,
  geometry.height,
);

/** The brand gradient with the same stops as the flat logo. */
const tiles = cells.map(({ x, y }) => {
  const along = (x - y + 78) / 156;
  const color =
    along < 0.55
      ? purple.clone().lerp(blue, along / 0.55)
      : blue.clone().lerp(cyan, (along - 0.55) / 0.45);
  return { x: x * scale, y: y * scale, color };
});

/** The SK mark built from tiles, with the spare tiles in orbit around it. */
export const brandMark: Formation = {
  surface: { kind: "wall", z: STUDIO_Z + 0.5 },
  sample(index, { time }, out) {
    const tile = tiles[index];
    if (!tile) {
      rest(index, time, out);
      return;
    }
    place(out, tile.x, tile.y, 0, sway(time));
    out.width = cell * scale * 0.95;
    out.height = cell * scale * 0.95;
    out.depth = DEPTH;
    out.r = tile.color.r;
    out.g = tile.color.g;
    out.b = tile.color.b;
    out.glow = 0.08;
  },
};
