/**
 * The web page the tiles build, drawn one character per tile (30 x 20).
 * The same drawing produces the 3D relief and the SVG shown without WebGL.
 */
export const WINDOW_COLUMNS = 30;
export const WINDOW_ROWS = 20;

export const windowLayout = [
  "cRcAcGccccuuuuuuuuuuuucccccccc",
  "pppppppppppppppppppppppppppppp",
  "pkkkppppppppppppppnnpnnpnnpaap",
  "pppppppppppppppppppppppppppppp",
  "phhhhhhhhhhhhpppiiiiiiiiiiiiip",
  "phhhhhhhhhhhhpppiiiiiiiiiiiiip",
  "ppppppppppppppppiiiiiiiiiiiiip",
  "phhhhhhhhpppppppiiiiiiiiiiiiip",
  "phhhhhhhhpppppppiiiiiiiiiiiiip",
  "ppppppppppppppppiiiiiiiiiiiiip",
  "pttttttttttttpppiiiiiiiiiiiiip",
  "pttttttttpppppppiiiiiiiiiiiiip",
  "ppppppppppppppppiiiiiiiiiiiiip",
  "pgggggppnnnnppppiiiiiiiiiiiiip",
  "pppppppppppppppppppppppppppppp",
  "prrrrrrrrpaaaaaaaaaaapbbbbbbbp",
  "pwwwwwwwwpwwwwwwwwwwwpwwwwwwwp",
  "pwwwwwwwwpwwwwwwwwwwwpwwwwwwwp",
  "pwwwwwwwwpwwwwwwwwwwwpwwwwwwwp",
  "pppppppppppppppppppppppppppppp",
] as const;

export type LayoutPart = { color: string; depth: number; glow?: number };

export const layoutParts: Record<string, LayoutPart> = {
  p: { color: "#dfe4ee", depth: 0.24 },
  c: { color: "#aab4c8", depth: 0.4 },
  u: { color: "#f4f6fb", depth: 0.5 },
  R: { color: "#7038f5", depth: 0.66, glow: 1.4 },
  A: { color: "#2f6bff", depth: 0.66, glow: 1.2 },
  G: { color: "#22d3ee", depth: 0.66, glow: 0.8 },
  k: { color: "#0a0f2e", depth: 0.5 },
  n: { color: "#98a5c0", depth: 0.4 },
  a: { color: "#2f6bff", depth: 0.6 },
  h: { color: "#10164a", depth: 0.86 },
  i: { color: "#4a4ff0", depth: 0.5 },
  t: { color: "#a4afc6", depth: 0.42 },
  g: { color: "#7038f5", depth: 1 },
  r: { color: "#7038f5", depth: 0.7 },
  b: { color: "#22d3ee", depth: 0.7 },
  w: { color: "#c9d0de", depth: 0.52 },
};
