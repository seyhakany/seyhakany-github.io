export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent smoothing. */
export const damp = (current: number, target: number, speed: number, delta: number) =>
  lerp(current, target, 1 - Math.exp(-speed * delta));
/** Positive modulo. */
export const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Repeatable pseudo-random number in [0, 1) for an integer seed. */
export function hash(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
