import { WINDOW_COLUMNS, WINDOW_ROWS, layoutParts, windowLayout } from "./formations/layout";

/** Merges equal neighbours in a row, so the drawing needs few shapes. */
const runs = windowLayout.flatMap((line, row) =>
  Array.from(line.matchAll(/(.)\1*/g), (match) => ({
    key: match[1],
    column: match.index,
    row,
    length: match[0].length,
  })),
);

/** The browser window as a flat drawing, from the same layout as the 3D tiles. */
export function WindowIllustration() {
  return (
    <svg viewBox={`-0.5 -0.5 ${WINDOW_COLUMNS + 1} ${WINDOW_ROWS + 1}`}>
      {runs.map(({ key, column, row, length }) => (
        <rect
          key={`${row}-${column}`}
          x={column}
          y={row}
          width={length + 0.02}
          height={1.02}
          fill={layoutParts[key].color}
        />
      ))}
    </svg>
  );
}
