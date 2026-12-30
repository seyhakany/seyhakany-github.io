import { describe, expect, it, vi } from "vitest";
import { createShakeDetector, seasonAt } from "@/components/season/season";

describe("season", () => {
  it("snows from December to the end of February", () => {
    const winters = Array.from({ length: 12 }, (_, month) => seasonAt(new Date(2026, month, 28)) === "winter");
    expect(winters).toEqual([true, true, ...new Array(9).fill(false), true]);
  });

  it("celebrates Khmer New Year in April only", () => {
    const months = Array.from({ length: 12 }, (_, month) => month).filter((month) => seasonAt(new Date(2027, month, 14)) === "newYear");
    expect(months).toEqual([3]);
  });
});

describe("shaking a phone", () => {
  /** Readings 60 times a second, as phones send them, from `start` for `length` milliseconds. */
  const play = (feel: ReturnType<typeof createShakeDetector>, start: number, length: number, side: (seconds: number) => number) => {
    for (let ms = 0; ms < length; ms += 1000 / 60) feel(side(ms / 1000), -9.8, 0.4, start + ms);
  };
  const swing = (strength: number, perSecond: number) => (s: number) => Math.sin(s * perSecond * Math.PI * 2) * strength;

  it("answers a shake of the hand, gentle or strong", () => {
    for (const [strength, perSecond] of [[12, 3], [18, 4], [30, 6]]) {
      const onShake = vi.fn();
      const feel = createShakeDetector(onShake);
      play(feel, 0, 1000, () => 0);
      play(feel, 1000, 1200, swing(strength, perSecond));
      expect(onShake).toHaveBeenCalled();
    }
  });

  it("ignores walking, a bump and turning the phone on its side", () => {
    const onShake = vi.fn();
    const feel = createShakeDetector(onShake);
    play(feel, 0, 4000, swing(4, 2));
    play(feel, 4000, 80, () => 25);
    play(feel, 4080, 2000, () => 0);
    for (let ms = 0; ms < 3000; ms += 1000 / 60) {
      const angle = Math.min(1, ms / 300) * (Math.PI / 2);
      feel(Math.sin(angle) * 9.8, -Math.cos(angle) * 9.8, 0, 7000 + ms);
    }
    expect(onShake).not.toHaveBeenCalled();
  });
});
