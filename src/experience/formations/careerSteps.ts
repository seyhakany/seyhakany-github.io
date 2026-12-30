import { Color } from "three";
import { FLOOR_Y, STUDIO_Z } from "../stages";
import type { Formation } from "./types";

/** One step for each role in `experience`. Five steps of these sizes use every tile. */
const FOOTPRINT = { columns: 4, rows: 5 };
const LAYERS_PER_STEP = 2;
const CELL = 0.44;
const LAYER = 0.38;
const bodies = ["#1b2360", "#222c74", "#2a3589", "#33409e", "#3d4bb8"].map((hex) => new Color(hex));
const tops = ["#c6ccda", "#22d3ee", "#2f6bff", "#7038f5", "#a78bfa"].map((hex) => new Color(hex));

const MIDDLE_COLUMN = (bodies.length * FOOTPRINT.columns - 1) / 2;
const MIDDLE_ROW = (FOOTPRINT.rows - 1) / 2;

/** How far a chosen step rises. */
export const STEP_LIFT = 0.32;

/** Where each step is, for the marker that stands on it and the area that can be tapped. */
export const stepSpots = bodies.map((_, step) => {
  const height = LAYERS_PER_STEP * (step + 1) * LAYER;
  return {
    x: (step * FOOTPRINT.columns + (FOOTPRINT.columns - 1) / 2 - MIDDLE_COLUMN) * CELL,
    top: FLOOR_Y + height,
    width: FOOTPRINT.columns * CELL,
    depth: FOOTPRINT.rows * CELL,
    height,
  };
});

type Cell = { x: number; y: number; z: number; color: Color; top: boolean; step: number };

const cells: Cell[] = [];
for (let step = 0; step < bodies.length; step += 1) {
  const layers = LAYERS_PER_STEP * (step + 1);
  for (let layer = 0; layer < layers; layer += 1) {
    for (let i = 0; i < FOOTPRINT.columns * FOOTPRINT.rows; i += 1) {
      const top = layer === layers - 1;
      cells.push({
        x: (step * FOOTPRINT.columns + (i % FOOTPRINT.columns) - MIDDLE_COLUMN) * CELL,
        y: FLOOR_Y + (layer + 0.5) * LAYER,
        z: STUDIO_Z + (Math.floor(i / FOOTPRINT.columns) - MIDDLE_ROW) * CELL,
        color: top ? tops[step] : bodies[step],
        top,
        step,
      });
    }
  }
}

export const careerSteps: Formation = {
  surface: { kind: "wall", z: STUDIO_Z + 1 },
  sample(index, { steps }, out) {
    const cell = cells[index];
    out.x = cell.x;
    const raised = steps[cell.step];
    out.y = cell.y + raised * STEP_LIFT;
    out.z = cell.z;
    out.turn = 0;
    out.width = CELL * 0.95;
    out.height = LAYER * 0.95;
    out.depth = CELL * 0.95;
    out.r = cell.color.r;
    out.g = cell.color.g;
    out.b = cell.color.b;
    out.glow = (cell.top ? 0.15 : 0) + raised * (cell.top ? 0.75 : 0.35);
  },
};

export const careerStepCount = cells.length;
