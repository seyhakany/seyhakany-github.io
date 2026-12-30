type Quaternion = readonly [x: number, y: number, z: number, w: number];

const RADIANS = Math.PI / 180;
/** The furthest the card leans, so its details stay readable. */
const MOST = 32;
const GAIN = 1.2;

/** The browser's three angles as one rotation, which has no jumps when the phone is held upright. */
export function toQuaternion(alpha: number, beta: number, gamma: number): Quaternion {
  const [x, y, z] = [beta, gamma, alpha].map((angle) => (angle * RADIANS) / 2);
  const [cx, cy, cz] = [x, y, z].map(Math.cos);
  const [sx, sy, sz] = [x, y, z].map(Math.sin);
  return [
    sx * cy * cz - cx * sy * sz,
    cx * sy * cz + sx * cy * sz,
    cx * cy * sz + sx * sy * cz,
    cx * cy * cz - sx * sy * sz,
  ];
}

/** The turn from one pose to another, as seen by the phone. */
function between([ax, ay, az, aw]: Quaternion, [bx, by, bz, bw]: Quaternion): Quaternion {
  const turn = [
    aw * bx - ax * bw - ay * bz + az * by,
    aw * by + ax * bz - ay * bw - az * bx,
    aw * bz - ax * by + ay * bx - az * bw,
    aw * bw + ax * bx + ay * by + az * bz,
  ] as const;
  // Both signs are the same turn. This one is the short way round.
  return turn[3] < 0 ? [-turn[0], -turn[1], -turn[2], -turn[3]] : turn;
}

function moveTowards(from: Quaternion, to: Quaternion, share: number): Quaternion {
  const sign = from.reduce((sum, value, index) => sum + value * to[index], 0) < 0 ? -1 : 1;
  const mixed = from.map((value, index) => value + (to[index] * sign - value) * share);
  const length = Math.hypot(...mixed);
  return mixed.map((value) => value / length) as unknown as Quaternion;
}

const limit = (degrees: number) => Math.max(-MOST, Math.min(MOST, degrees * GAIN));

/**
 * Turns phone poses into the lean of a card that hangs still behind the glass. The pose it leans away
 * from slowly follows the phone, so the card settles flat however the phone is held.
 */
export function createTilt() {
  let rest: Quaternion | null = null;
  let previous = 0;
  return (alpha: number, beta: number, gamma: number, screenAngle: number, time: number) => {
    const pose = toQuaternion(alpha, beta, gamma);
    rest = rest ? moveTowards(rest, pose, 1 - Math.exp(-(time - previous) / 6000)) : pose;
    previous = time;
    const [x, y] = between(rest, pose).map((part) => (2 * Math.asin(Math.max(-1, Math.min(1, part)))) / RADIANS);
    // The sensor's axes stay with the phone when the screen turns to landscape.
    const cos = Math.cos(screenAngle * RADIANS);
    const sin = Math.sin(screenAngle * RADIANS);
    return { rotateX: limit(x * cos + y * sin), rotateY: limit(x * sin - y * cos) };
  };
}
