import { packWord } from "@/experience/formations/writing";

const WIDTH = 300;
const HEIGHT = 230;
const STROKE = 27;
const POINTS = [[40, 120], [115, 190], [260, 40]] as const;

function distance(x: number, y: number, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) {
  const [dx, dy] = [bx - ax, by - ay];
  const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * along, y - ay - dy * along);
}

/** A tick, as places for the tiles. */
export const shapeTick = () =>
  packWord(
    (x, y) => Math.min(distance(x, y, POINTS[0], POINTS[1]), distance(x, y, POINTS[1], POINTS[2])) < STROKE,
    WIDTH,
    HEIGHT,
  );
