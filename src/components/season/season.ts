export type Season = "winter" | null;

/** Which decoration the date calls for. Winter runs from December to the end of February. */
export function seasonAt(date: Date): Season {
  return [11, 0, 1].includes(date.getMonth()) ? "winter" : null;
}

/** Notices a phone being shaken: several strong pushes in a short time, not a single bump. */
export function createShakeDetector(onShake: () => void, { force = 13, pushes = 3, within = 900 } = {}) {
  let last: { x: number; y: number; z: number } | null = null;
  let times: number[] = [];
  return (x: number, y: number, z: number, now: number) => {
    const change = last ? Math.hypot(x - last.x, y - last.y, z - last.z) : 0;
    last = { x, y, z };
    if (change < force) return;
    times = [...times.filter((time) => now - time < within), now];
    if (times.length < pushes) return;
    times = [];
    onShake();
  };
}
