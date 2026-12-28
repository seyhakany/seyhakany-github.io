import { describe, expect, it, vi } from "vitest";
import { createShakeDetector, seasonAt } from "@/components/season/season";

describe("season", () => {
  it("snows from December to the end of February", () => {
    const winters = Array.from({ length: 12 }, (_, month) => seasonAt(new Date(2026, month, 28)) === "winter");
    expect(winters).toEqual([true, true, ...new Array(9).fill(false), true]);
  });
});

describe("shaking a phone", () => {
  it("answers a real shake but not a bump or a walk", () => {
    const onShake = vi.fn();
    const feel = createShakeDetector(onShake);
    for (let i = 0; i < 40; i += 1) feel(Math.sin(i) * 3, 9.8, 0, i * 60);
    feel(25, 9.8, 0, 3000);
    expect(onShake).not.toHaveBeenCalled();
    for (let i = 0; i < 6; i += 1) feel(i % 2 ? 18 : -18, 9.8, 0, 6000 + i * 100);
    expect(onShake).toHaveBeenCalled();
  });
});
