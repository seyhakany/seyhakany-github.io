import { Color } from "three";
import type { ThemeName } from "../runtime";
import { hash, smoothstep, wrap } from "../math";
import { FLOOR_Y, projectPosition } from "../stages";
import { projects } from "@/content/portfolio";
import { TILE_COUNT, type Formation } from "./types";

const COLUMNS = 25;
const ROWS = TILE_COUNT / COLUMNS;
const SPACING = 0.92;
const LENGTH = ROWS * SPACING;

// Dark or pale enough to sit behind text; the few accents stay small.
const palettes: Record<ThemeName, Color[]> = {
  dark: ["#141b4d", "#10153c", "#1b2566", "#0c1030"].map((hex) => new Color(hex)),
  light: ["#ffffff", "#eaedf5", "#d5dbe8", "#f5f7fb"].map((hex) => new Color(hex)),
};
const accents = ["#7038f5", "#2f6bff", "#22d3ee"].map((hex) => new Color(hex));
const screens = projects.map((_, index) => projectPosition(index));

/** An endless floor that travels with the visitor and rises under each project. */
export const floor: Formation = {
  surface: { kind: "floor", y: FLOOR_Y + 0.4 },
  sample(index, { time, theme, focusZ }, out) {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const start = focusZ - LENGTH * 0.72;
    const x = (column - (COLUMNS - 1) / 2) * SPACING;
    // Each tile owns one row of an infinite grid, so the floor stands still in the world.
    const z = start + wrap(row * SPACING - start, LENGTH);
    const worldRow = Math.round(z / SPACING);
    const seed = hash(worldRow * 131 + column);

    let rise = 0;
    for (const screen of screens) {
      const dx = (x - screen.x) / 2.6;
      const dz = (z - screen.z) / 1.3;
      rise = Math.max(rise, Math.exp(-(dx * dx + dz * dz)));
    }
    const wave = Math.sin(x * 0.5 + time * 0.5) * Math.cos(z * 0.42 - time * 0.4);
    const height = 0.34 + seed * 0.22 + wave * 0.12 + rise * 0.72;

    // Shrink rows at both ends so none pop in or out.
    const edge = (z - start) / LENGTH;
    const presence = smoothstep(0, 0.12, edge) * (1 - smoothstep(0.9, 1, edge));
    const accent = seed > 0.975;
    const color = accent ? accents[Math.floor(seed * 1e4) % 3] : palettes[theme][Math.floor(seed * 37) % 4];
    const size = SPACING * 0.9 * presence * (accent ? 0.5 : 1);

    out.x = x;
    out.y = FLOOR_Y + height / 2;
    out.z = z;
    out.turn = 0;
    out.width = Math.max(size, 0.0001);
    out.height = Math.max(height * presence, 0.0001);
    out.depth = Math.max(size, 0.0001);
    out.r = color.r;
    out.g = color.g;
    out.b = color.b;
    out.glow = accent ? 0.5 : 0;
  },
};
