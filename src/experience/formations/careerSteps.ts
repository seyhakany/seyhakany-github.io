import { Color } from "three";
import { FLOOR_Y, STUDIO_Z } from "../stages";
import type { Formation } from "./types";

/** Four steps for four roles: intern, junior, senior and lead. */
const FOOTPRINT = { columns: 5, rows: 4 };
const LAYERS_PER_STEP = 3;
const CELL = 0.44;
const LAYER = 0.38;
const bodies = ["#8d99b5", "#a5afc6", "#bdc5d6", "#dfe4ee"].map((hex) => new Color(hex));
const tops = ["#c6ccda", "#22d3ee", "#2f6bff", "#7038f5"].map((hex) => new Color(hex));

type Cell = { x: number; y: number; z: number; color: Color; top: boolean };

const cells: Cell[] = [];
for (let step = 0; step < 4; step += 1) {
  const layers = LAYERS_PER_STEP * (step + 1);
  for (let layer = 0; layer < layers; layer += 1) {
    for (let i = 0; i < FOOTPRINT.columns * FOOTPRINT.rows; i += 1) {
      const top = layer === layers - 1;
      cells.push({
        x: (step * FOOTPRINT.columns + (i % FOOTPRINT.columns) - 9.5) * CELL,
        y: FLOOR_Y + (layer + 0.5) * LAYER,
        z: STUDIO_Z + (Math.floor(i / FOOTPRINT.columns) - 1.5) * CELL,
        color: top ? tops[step] : bodies[step],
        top,
      });
    }
  }
}

export const careerSteps: Formation = {
  surface: { kind: "wall", z: STUDIO_Z + 1 },
  sample(index, _context, out) {
    const cell = cells[index];
    out.x = cell.x;
    out.y = cell.y;
    out.z = cell.z;
    out.turn = 0;
    out.width = CELL * 0.95;
    out.height = LAYER * 0.95;
    out.depth = CELL * 0.95;
    out.r = cell.color.r;
    out.g = cell.color.g;
    out.b = cell.color.b;
    out.glow = cell.top ? 0.15 : 0;
  },
};

export const careerStepCount = cells.length;
