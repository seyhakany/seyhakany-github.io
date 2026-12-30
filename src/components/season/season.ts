export type Season = "winter" | "newYear" | null;

/** Which decoration the date calls for. Winter runs from December to the end of February, and Khmer New Year is in the middle of April. */
export function seasonAt(date: Date): Season {
  const month = date.getMonth();
  if (month === 3) return "newYear";
  return [11, 0, 1].includes(month) ? "winter" : null;
}

/**
 * Notices a phone being shaken: several strong pushes back and forth in a short time, not a
 * single bump or turn. Phones report movement about 60 times a second, so one shake is spread
 * over many readings and each push is measured against the phone's resting weight.
 */
export function createShakeDetector(onShake: () => void, { force = 8, pushes = 3, within = 1000 } = {}) {
  let rest: [number, number, number] | null = null;
  let before = 0;
  let lastPush: [number, number, number] = [0, 0, 0];
  let times: number[] = [];
  return (x: number, y: number, z: number, now: number) => {
    rest ??= [x, y, z];
    const follow = 1 - Math.exp(-Math.min(now - before, 100) / 600);
    before = now;
    rest = [rest[0] + (x - rest[0]) * follow, rest[1] + (y - rest[1]) * follow, rest[2] + (z - rest[2]) * follow];
    const push: [number, number, number] = [x - rest[0], y - rest[1], z - rest[2]];
    if (Math.hypot(...push) < force) return;
    times = times.filter((time) => now - time < within);
    // The same push goes on until the phone is thrown the other way.
    const turned = push[0] * lastPush[0] + push[1] * lastPush[1] + push[2] * lastPush[2] < 0;
    if (times.length > 0 && !turned) return;
    lastPush = push;
    times.push(now);
    if (times.length < pushes) return;
    times = [];
    onShake();
  };
}
