import { Color } from "three";
import { hash, lerp, smoothstep } from "../math";
import { STUDIO_Z } from "../stages";
import { brandMark } from "./brandMark";
import { place, rest, sway } from "./logos";
import { TILE_COUNT, createTile, type Formation, type FormationContext, type Tile } from "./types";

/** Places for the tiles that together read as a word, in world units around its centre. */
export type Word = { size: number; places: { x: number; y: number; color: Color }[] };

/** What the tiles of the contact section show. Null stands for the SK mark. */
export type Writing = { from: Word | null; to: Word | null; next: Word | null; progress: number };

export const createWriting = (): Writing => ({ from: null, to: null, next: null, progress: 1 });

const SECONDS = 1.1;
const MAX_WIDTH = 9.4;
const MAX_HEIGHT = 3.2;
const DEPTH = 0.5;
const purple = new Color("#7038f5");
const blue = new Color("#2f6bff");
const cyan = new Color("#22d3ee");

/** Covers the filled pixels of a picture with the smallest square tiles there are enough of. */
export function packWord(filled: (x: number, y: number) => boolean, width: number, height: number): Word | null {
  // Running totals make it cheap to ask how full any square is.
  const total = new Uint32Array((width + 1) * (height + 1));
  let left = width;
  let right = 0;
  let top = height;
  let bottom = 0;
  for (let y = 0; y < height; y += 1) {
    let row = 0;
    for (let x = 0; x < width; x += 1) {
      if (filled(x, y)) {
        row += 1;
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
      }
      total[(y + 1) * (width + 1) + x + 1] = total[y * (width + 1) + x + 1] + row;
    }
  }
  if (right <= left) return null;
  const at = (x: number, y: number) => total[Math.min(height, y) * (width + 1) + Math.min(width, x)];

  const collect = (cell: number) => {
    const spots: { x: number; y: number }[] = [];
    for (let y = top; y < bottom; y += cell) {
      for (let x = left; x < right; x += cell) {
        const [x0, y0, x1, y1] = [x, y, x + cell, y + cell].map(Math.round);
        const share = (at(x1, y1) - at(x0, y1) - at(x1, y0) + at(x0, y0)) / (cell * cell);
        if (share > 0.48) spots.push({ x: x + cell / 2, y: y + cell / 2 });
      }
    }
    return spots;
  };
  let cell = 4;
  let spots = collect(cell);
  while (spots.length > TILE_COUNT) {
    cell *= 1.04;
    spots = collect(cell);
  }
  if (!spots.length) return null;

  const scale = Math.min(MAX_WIDTH / (right - left), MAX_HEIGHT / (bottom - top));
  const [middleX, middleY] = [(left + right) / 2, (top + bottom) / 2];
  return {
    size: cell * scale * 0.93,
    places: spots.map(({ x, y }) => {
      const along = (x - left) / (right - left);
      return {
        x: (x - middleX) * scale,
        y: (middleY - y) * scale,
        color: along < 0.55 ? purple.clone().lerp(blue, along / 0.55) : blue.clone().lerp(cyan, (along - 0.55) / 0.45),
      };
    }),
  };
}

export function advanceWriting(writing: Writing, delta: number) {
  writing.progress = Math.min(1, writing.progress + delta / SECONDS);
  // A new word waits for the last one to finish, so tiles never jump.
  if (writing.progress < 1 || writing.to === writing.next) return;
  Object.assign(writing, { from: writing.to, to: writing.next, progress: 0 });
}

export function settleWriting(writing: Writing) {
  Object.assign(writing, { from: writing.next, to: writing.next, progress: 1 });
}

function sampleShape(word: Word | null, index: number, context: FormationContext, out: Tile) {
  if (!word) {
    brandMark.sample(index, context, out);
    return;
  }
  const spot = word.places[index];
  if (!spot) {
    rest(index, context.time, out);
    return;
  }
  // Turns less than the mark, so the letters stay readable.
  place(out, spot.x, spot.y, 0, sway(context.time) * 0.6);
  out.width = word.size;
  out.height = word.size;
  out.depth = DEPTH;
  out.r = spot.color.r;
  out.g = spot.color.g;
  out.b = spot.color.b;
  out.glow = 0.12;
}

const target = createTile();
const keys = Object.keys(target) as (keyof Tile)[];

/** The SK mark, or the word a visitor has written, or the tiles on their way between the two. */
export const writing: Formation = {
  surface: { kind: "wall", z: STUDIO_Z + 0.5 },
  sample(index, context, out) {
    const { from, to, progress } = context.writing;
    if (progress >= 1 || from === to) {
      sampleShape(to, index, context, out);
      return;
    }
    const delay = hash(index * 7 + 3) * 0.45;
    const t = smoothstep(delay, delay + 0.55, progress);
    sampleShape(from, index, context, out);
    sampleShape(to, index, context, target);
    for (const key of keys) out[key] = lerp(out[key], target[key], t);
    const flight = Math.sin(Math.PI * t);
    out.x += (hash(index * 3 + 11) - 0.5) * 2.6 * flight;
    out.y += (hash(index * 5 + 17) - 0.5) * 2.6 * flight;
    out.z += hash(index * 9 + 23) * 3 * flight;
  },
};
