import { Color } from "three";
import type { ThemeName } from "./runtime";
import { ABOUT, CONTACT, FIRST_PROJECT, LAST_PROJECT } from "./stages";

type Backdrop = { top: string; horizon: string; glow: string };

/** Backdrop colours at the points where the environment changes. */
const backdrops: Record<ThemeName, { at: number; colors: Backdrop }[]> = {
  dark: [
    { at: 0, colors: { top: "#04061a", horizon: "#0b0f38", glow: "#3a27b8" } },
    { at: FIRST_PROJECT, colors: { top: "#030512", horizon: "#080c26", glow: "#16357f" } },
    { at: LAST_PROJECT, colors: { top: "#030512", horizon: "#070d2a", glow: "#0f4470" } },
    { at: ABOUT, colors: { top: "#05082a", horizon: "#0c1650", glow: "#2447c9" } },
    { at: CONTACT - 1, colors: { top: "#0b0524", horizon: "#170c44", glow: "#5a2bc8" } },
    { at: CONTACT, colors: { top: "#04061a", horizon: "#0b0f38", glow: "#3a27b8" } },
  ],
  light: [
    { at: 0, colors: { top: "#c3c8ee", horizon: "#e4e7f6", glow: "#ffffff" } },
    { at: FIRST_PROJECT, colors: { top: "#c6cfde", horizon: "#e8ecf3", glow: "#ffffff" } },
    { at: LAST_PROJECT, colors: { top: "#bddbe4", horizon: "#e3f1f5", glow: "#ffffff" } },
    { at: ABOUT, colors: { top: "#bccdf8", horizon: "#e2eafd", glow: "#ffffff" } },
    { at: CONTACT - 1, colors: { top: "#d3c4fb", horizon: "#ede7fe", glow: "#ffffff" } },
    { at: CONTACT, colors: { top: "#c3c8ee", horizon: "#e4e7f6", glow: "#ffffff" } },
  ],
};

const compiled = Object.fromEntries(
  Object.entries(backdrops).map(([theme, stops]) => [
    theme,
    stops.map(({ at, colors }) => ({
      at,
      top: new Color(colors.top),
      horizon: new Color(colors.horizon),
      glow: new Color(colors.glow),
    })),
  ]),
) as unknown as Record<ThemeName, { at: number; top: Color; horizon: Color; glow: Color }[]>;

export function sampleBackdrop(
  theme: ThemeName,
  stage: number,
  out: { top: Color; horizon: Color; glow: Color },
) {
  const stops = compiled[theme];
  let next = stops.findIndex((stop) => stop.at >= stage);
  if (next === -1) next = stops.length - 1;
  const b = stops[next];
  const a = stops[Math.max(next - 1, 0)];
  const t = a === b ? 0 : (stage - a.at) / (b.at - a.at);
  out.top.lerpColors(a.top, b.top, t);
  out.horizon.lerpColors(a.horizon, b.horizon, t);
  out.glow.lerpColors(a.glow, b.glow, t);
}
