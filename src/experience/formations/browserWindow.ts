import { Color } from "three";
import { WINDOW_COLUMNS, WINDOW_ROWS, layoutParts, windowLayout } from "./layout";
import type { Formation } from "./types";

const CELL = 0.32;
const SIZE = CELL * 0.94;
const parts = Object.fromEntries(
  Object.entries(layoutParts).map(([key, part]) => [
    key,
    { ...part, color: new Color(part.color), glow: part.glow ?? 0 },
  ]),
);
const pictureTop = new Color("#22d3ee");
const pictureBottom = new Color("#6a2ff0");
const mixed = new Color();

/** Tiles standing up as a browser window with a page in it. */
export function browserWindow(centerZ: number): Formation {
  return {
    surface: { kind: "wall", z: centerZ + 0.4 },
    sample(index, { time }, out) {
      const column = index % WINDOW_COLUMNS;
      const row = Math.floor(index / WINDOW_COLUMNS);
      const key = windowLayout[row][column];
      const part = parts[key];
      let depth = part.depth;
      let color = part.color;
      if (key === "i") {
        // The page's picture is a slow wave, so the window never looks like a still image.
        const wave = Math.sin(column * 0.55 + time * 0.8) + Math.cos(row * 0.7 - time * 0.6);
        depth += 0.16 * (wave + 2);
        color = mixed.lerpColors(pictureBottom, pictureTop, (wave + 2) / 4);
      }
      out.x = (column - (WINDOW_COLUMNS - 1) / 2) * CELL;
      out.y = ((WINDOW_ROWS - 1) / 2 - row) * CELL;
      out.z = centerZ + depth / 2;
      out.turn = 0;
      out.width = SIZE;
      out.height = SIZE;
      out.depth = depth;
      out.r = color.r;
      out.g = color.g;
      out.b = color.b;
      out.glow = part.glow;
    },
  };
}
