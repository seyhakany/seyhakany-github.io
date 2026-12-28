import { describe, expect, it } from "vitest";
import { chooseTier, lowerTier } from "@/experience/quality/tiers";

const desktop = { width: 1440, coarsePointer: false, cores: 8, memory: 8 };

describe("quality tier", () => {
  it("gives capable desktops every effect", () => {
    expect(chooseTier(desktop)).toBe("high");
    expect(chooseTier({ ...desktop, memory: undefined })).toBe("high");
  });
  it("starts phones lower", () => {
    expect(chooseTier({ ...desktop, width: 390, coarsePointer: true })).toBe("medium");
  });
  it("uses the lightest scene on weak devices and with data saver", () => {
    expect(chooseTier({ ...desktop, cores: 2 })).toBe("low");
    expect(chooseTier({ ...desktop, memory: 2 })).toBe("low");
    expect(chooseTier({ ...desktop, saveData: true })).toBe("low");
  });
  it("steps down one tier at a time and stops at the lowest", () => {
    expect(lowerTier("high")).toBe("medium");
    expect(lowerTier("medium")).toBe("low");
    expect(lowerTier("low")).toBeNull();
  });
});
