import { describe, expect, it } from "vitest";
import { Reading } from "@/experience/animation/Reading";
import { advanceWriting, createWriting, packWord, settleWriting } from "@/experience/formations/writing";
import { shapeTick } from "@/components/writing/shapeTick";
import { TILE_COUNT } from "@/experience/formations/types";

describe("words made of tiles", () => {
  it("covers a drawing with no more tiles than there are, inside the frame", () => {
    // Two thick bars, like the letter H without its middle.
    const word = packWord((x, y) => y > 20 && y < 180 && ((x > 40 && x < 90) || (x > 210 && x < 260)), 300, 200)!;
    expect(word.places.length).toBeGreaterThan(200);
    expect(word.places.length).toBeLessThanOrEqual(TILE_COUNT);
    for (const { x, y } of word.places) {
      expect(Math.abs(x)).toBeLessThan(4.8);
      expect(Math.abs(y)).toBeLessThan(1.8);
    }
  });

  it("draws a tick whose long arm rises to the right", () => {
    const { places } = shapeTick()!;
    expect(places.length).toBeGreaterThan(200);
    const lowest = places.reduce((low, place) => (place.y < low.y ? place : low));
    const highest = places.reduce((high, place) => (place.y > high.y ? place : high));
    expect(lowest.x).toBeLessThan(0);
    expect(highest.x).toBeGreaterThan(1);
  });

  it("writes nothing for an empty drawing", () => {
    expect(packWord(() => false, 50, 50)).toBeNull();
  });

  it("finishes one word before it starts the next, and returns to the mark", () => {
    const words = [30, 60].map((width) => packWord((x) => x < width, 100, 40)!);
    const writing = createWriting();
    writing.next = words[0];
    advanceWriting(writing, 0.016);
    advanceWriting(writing, 0.3);
    writing.next = words[1];
    advanceWriting(writing, 0.3);
    expect(writing.to).toBe(words[0]);
    for (let i = 0; i < 20; i += 1) advanceWriting(writing, 0.2);
    expect(writing).toMatchObject({ to: words[1], progress: 1 });
    writing.next = null;
    settleWriting(writing);
    expect(writing).toMatchObject({ from: null, to: null, progress: 1 });
  });
});

describe("scrolling pictures", () => {
  it("reads to the bottom, comes back, and starts over after leaving", () => {
    const reading = new Reading(0);
    const seen = Array.from({ length: 1200 }, () => reading.advance(true, 3, 1 / 60));
    expect(Math.max(...seen)).toBe(1);
    expect(seen[60]).toBe(0);
    expect(seen.slice(700).some((value) => value === 0)).toBe(true);
    for (let i = 1; i < seen.length; i += 1) expect(Math.abs(seen[i] - seen[i - 1])).toBeLessThan(0.03);
    expect(reading.advance(false, 3, 1 / 60)).toBe(0);
    expect(new Reading(0).advance(true, 1, 10)).toBe(0);
  });
});
