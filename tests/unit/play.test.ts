import { describe, expect, it } from "vitest";
import {
  BURST_SECONDS,
  LAST_STEP,
  advancePlay,
  advanceSpin,
  burstAmount,
  createPlay,
  sendMarker,
  settlePlay,
} from "@/experience/animation/play";
import { ABOUT, HOME } from "@/experience/stages";

const FRAME = 1 / 60;

describe("spinning logos", () => {
  it("keeps turning after a throw, then stops facing forward", () => {
    const spin = { angle: 0, velocity: 9, held: null };
    for (let i = 0; i < 30; i += 1) advanceSpin(spin, FRAME);
    expect(spin.angle).toBeGreaterThan(3);
    for (let i = 0; i < 900; i += 1) advanceSpin(spin, FRAME);
    const turns = spin.angle / (Math.PI * 2);
    expect(turns).toBeCloseTo(Math.round(turns), 2);
    expect(spin.velocity).toBeCloseTo(0, 2);
  });

  it("follows the hand while held", () => {
    const spin = { angle: 0, velocity: 0, held: 2 };
    for (let i = 0; i < 60; i += 1) advanceSpin(spin, FRAME);
    expect(spin.angle).toBeCloseTo(2, 2);
  });
});

describe("career marker", () => {
  it("climbs one step at a time on arrival, goes where it is sent, and starts over", () => {
    const play = createPlay(3);
    const visited = new Set<number>();
    for (let i = 0; i < 240; i += 1) {
      advancePlay(play, ABOUT, FRAME);
      expect(Math.abs(play.marker.to - play.marker.from)).toBeLessThanOrEqual(1);
      visited.add(play.marker.to);
    }
    expect([...visited]).toEqual([0, 1, 2, 3, 4]);
    expect(play.steps[LAST_STEP]).toBeCloseTo(1, 2);
    sendMarker(play, 0);
    for (let i = 0; i < 240; i += 1) advancePlay(play, ABOUT, FRAME);
    expect(play.marker.to).toBe(0);
    advancePlay(play, HOME, FRAME);
    expect(play.marker.target).toBe(0);
  });

  it("stands on the last role without movement, and moves straight to a chosen one", () => {
    const play = createPlay(3);
    settlePlay(play);
    expect(play.marker.to).toBe(LAST_STEP);
    sendMarker(play, 0);
    settlePlay(play);
    expect(play.marker.to).toBe(0);
    settlePlay(play);
    expect(play.marker.to).toBe(0);
  });
});

describe("logo burst", () => {
  it("starts and ends with every tile in place", () => {
    for (const delay of [0, 0.5, 1]) {
      expect(burstAmount(0, delay)).toBe(0);
      expect(burstAmount(0.6, delay)).toBeGreaterThan(0.95);
      expect(burstAmount(BURST_SECONDS, delay)).toBeCloseTo(0, 5);
    }
  });
});
