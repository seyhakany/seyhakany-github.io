/** Length of the build-up in seconds. After it the logo only floats. */
export const DURATION = 2.7;

const ramp = (time: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Everything the scene needs to know about one moment of the animation. */
export function frameAt(time: number) {
  return {
    /** Fragments emerge, fly in and lock together. */
    assemble: ramp(time, 0, 1.65),
    /** The polish line crosses the letters along the 45 degree axis. */
    sweep: -2.7 + easeInOut(ramp(time, 1.45, 2.35)) * 5.6,
    orbit: easeOut(ramp(time, 1.9, DURATION)),
    /** The camera glides from a low angle to straight on. */
    camera: 1 - easeInOut(ramp(time, 0, 2.4)),
    /** Strength of floating and pointer response. */
    life: easeOut(ramp(time, 2, 3.4)),
  };
}
