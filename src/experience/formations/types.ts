import type { ThemeName } from "../runtime";
import type { Writing } from "./writing";

export const TILE_COUNT = 600;

/** Transform and colour of one tile. Colours are linear RGB. */
export type Tile = {
  x: number;
  y: number;
  z: number;
  /** Rotation around the vertical axis. */
  turn: number;
  width: number;
  height: number;
  depth: number;
  r: number;
  g: number;
  b: number;
  /** Extra light emitted by the tile, picked up by bloom. */
  glow: number;
};

export type FormationContext = {
  time: number;
  theme: ThemeName;
  focusX: number;
  focusZ: number;
  /** How far each framework's logo has been turned by hand, in radians. */
  spins: readonly { angle: number }[];
  /** How far each career step is raised, from 0 to 1. */
  steps: readonly number[];
  /** What the tiles of the contact section show. */
  writing: Writing;
};

export type Formation = {
  /** Writes tile `index` into `out`. Must depend only on its arguments. */
  sample(index: number, context: FormationContext, out: Tile): void;
  /** Surface the pointer pushes against. */
  surface: { kind: "wall"; z: number } | { kind: "floor"; y: number };
};

export const createTile = (): Tile => ({
  x: 0,
  y: 0,
  z: 0,
  turn: 0,
  width: 1,
  height: 1,
  depth: 1,
  r: 1,
  g: 1,
  b: 1,
  glow: 0,
});
