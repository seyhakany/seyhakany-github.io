import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Shape, ShapeUtils, Vector2 } from "three";

export type Outline = number[][];

/** Drawing units per world unit. The mark is 64 units tall, so 2 world units. */
export const SCALE = 1 / 32;
const CENTER_X = 47;
const CENTER_Y = 32;

/** Total thickness in drawing units, just under one stroke (14) of the mark. */
const DEPTH = 12;
/** One hard 45 degree chamfer: the same angle as the letterforms. */
const BEVEL = 1.7;

const project = ([x, y]: number[]) => new Vector2((x - CENTER_X) * SCALE, (CENTER_Y - y) * SCALE);

/** Position along the brand gradient, 0 at the top left and 1 at the bottom right. */
const along = (x: number, y: number) => (x - y + 78 * SCALE) / (156 * SCALE);

function withGradientUv(geometry: BufferGeometry) {
  const position = geometry.getAttribute("position");
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    uv[i * 2] = along(position.getX(i), position.getY(i));
    uv[i * 2 + 1] = 0.5;
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  return geometry;
}

/**
 * The finished letters. The bevel is cut inward (negative offset), so the
 * silhouette is exactly the outline of the flat logo.
 */
export function createSolid(outlines: Outline[]): BufferGeometry {
  const geometry = new ExtrudeGeometry(
    outlines.map((outline) => new Shape(outline.map(project))),
    {
      depth: (DEPTH - BEVEL * 2) * SCALE,
      bevelEnabled: true,
      bevelSize: BEVEL * SCALE,
      bevelThickness: BEVEL * SCALE,
      bevelOffset: -BEVEL * SCALE,
      bevelSegments: 1,
      curveSegments: 1,
    },
  );
  geometry.translate(0, 0, -(DEPTH / 2 - BEVEL) * SCALE);
  geometry.clearGroups();
  return withGradientUv(geometry);
}

type Triangle = [Vector2, Vector2, Vector2];

const area = ([a, b, c]: Triangle) =>
  Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;

/** Halves a triangle across its longest edge until every piece is small. */
function shatter(triangle: Triangle, limit: number): Triangle[] {
  if (area(triangle) <= limit) return [triangle];
  const [a, b, c] = triangle;
  const edges: [number, Triangle][] = [
    [a.distanceTo(b), [a, b, c]],
    [b.distanceTo(c), [b, c, a]],
    [c.distanceTo(a), [c, a, b]],
  ];
  const [p, q, r] = edges.sort((m, n) => n[0] - m[0])[0][1];
  const middle = p.clone().add(q).multiplyScalar(0.5);
  return [...shatter([p, middle, r], limit), ...shatter([middle, q, r], limit)];
}

/** Repeatable pseudo-random numbers, so the intro looks the same every time. */
function sequence(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/**
 * The same letters cut into rigid prisms that fit together without gaps. Each
 * vertex carries its piece's centre, flight path and spin, so one draw call
 * and one uniform animate every piece.
 */
export function createFragments(outlines: Outline[]): BufferGeometry {
  const random = sequence(94064);
  const position: number[] = [];
  const normal: number[] = [];
  const center: number[] = [];
  const flight: number[] = [];
  const spin: number[] = [];
  const front = (DEPTH / 2) * SCALE;

  for (const outline of outlines) {
    const points = outline.map(project);
    if (ShapeUtils.isClockWise(points)) points.reverse();
    const pieces = ShapeUtils.triangulateShape(points, []).flatMap(([a, b, c]) =>
      shatter([points[a], points[b], points[c]], 0.07),
    );

    for (const piece of pieces) {
      const cx = (piece[0].x + piece[1].x + piece[2].x) / 3;
      const cy = (piece[0].y + piece[1].y + piece[2].y) / 3;
      const angle = Math.atan2(cy, cx) + (random() - 0.5) * 1.6;
      const reach = 0.7 + random() * 1.5;
      const path = [Math.cos(angle) * reach, Math.sin(angle) * reach, (random() - 0.5) * 2.6];
      /* Pieces lock in from the top left to the bottom right. */
      const delay = Math.min(1, Math.max(0, along(cx, cy) * 0.6 + random() * 0.4 - 0.1));
      const turn = [random() - 0.5, random() - 0.5, random() - 0.5];
      const length = Math.hypot(...turn) || 1;
      const axis = turn.map((v) => v / length);
      const angleOfSpin = 2 + random() * 3;

      const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
        position.push(x, y, z);
        normal.push(nx, ny, nz);
        center.push(cx, cy, 0);
        flight.push(path[0], path[1], path[2], delay);
        spin.push(axis[0], axis[1], axis[2], angleOfSpin);
      };

      for (const v of piece) push(v.x, v.y, front, 0, 0, 1);
      for (const v of [...piece].reverse()) push(v.x, v.y, -front, 0, 0, -1);
      for (let i = 0; i < 3; i += 1) {
        const a = piece[i];
        const b = piece[(i + 1) % 3];
        const length2 = a.distanceTo(b);
        const nx = (b.y - a.y) / length2;
        const ny = (a.x - b.x) / length2;
        push(a.x, a.y, -front, nx, ny, 0);
        push(b.x, b.y, -front, nx, ny, 0);
        push(b.x, b.y, front, nx, ny, 0);
        push(a.x, a.y, -front, nx, ny, 0);
        push(b.x, b.y, front, nx, ny, 0);
        push(a.x, a.y, front, nx, ny, 0);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("aCenter", new BufferAttribute(new Float32Array(center), 3));
  geometry.setAttribute("aFlight", new BufferAttribute(new Float32Array(flight), 4));
  geometry.setAttribute("aSpin", new BufferAttribute(new Float32Array(spin), 4));
  return geometry;
}
