import geometry from "../geometry.json";
import styles from "./guidelines.module.css";

const { width, height, s, k } = geometry;
const outline = (points: number[][]) => `M${points.map((point) => point.join(" ")).join("L")}Z`;
const steps = (length: number, size: number) => Array.from({ length: length / size + 1 }, (_, i) => i * size);

/** The mark on its unit grid, with the measurements that define it. */
export function Construction() {
  return (
    <svg
      className={styles.construction}
      viewBox="-14 -14 122 92"
      role="img"
      aria-label="The SK mark on a grid of 94 by 64 units. Strokes are 14 units, the channel is 8 units wide, and every diagonal runs at 45 degrees."
    >
      <g className={styles.grid}>
        {steps(94, 2).map((x) => (
          <line key={`x${x}`} x1={x} x2={x} y1="0" y2={height} />
        ))}
        {steps(64, 2).map((y) => (
          <line key={`y${y}`} x1="0" x2={width} y1={y} y2={y} />
        ))}
      </g>
      <g className={styles.guides}>
        {/* The channel edges, extended: two pairs of parallel 45 degree lines. */}
        <line x1="80" y1="-6" x2="6" y2="68" />
        <line x1="72" y1="-6" x2="-2" y2="68" />
        <line x1="4" y1="-6" x2="78" y2="68" />
        <line x1="-4" y1="-6" x2="70" y2="68" />
      </g>
      <path className={styles.outline} d={outline(s) + outline(k)} />
      <g className={styles.points}>
        {[...s, ...k].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="0.8" />
        ))}
      </g>
      <g className={styles.measures}>
        <path d="M0 -6V-4M94 -6V-4M0 -5H94M-6 0H-4M-6 64H-4M-5 0V64M97 0H99M97 14H99M98 0V14M66 67V69M74 67V69M66 68H74" />
        <text x="47" y="-7.5" textAnchor="middle">94</text>
        <text x="-7.5" y="33.5" textAnchor="end">64</text>
        <text x="100.5" y="8.5">14</text>
        <text x="70" y="73.5" textAnchor="middle">8</text>
      </g>
    </svg>
  );
}
