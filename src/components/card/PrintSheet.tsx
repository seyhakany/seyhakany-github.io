import { CARD } from "@/content/card";
import { BackArt, FrontArt, WITH_BLEED } from "./CardFaces";
import styles from "./card.module.css";

const COLUMNS = 2;
const ROWS = 4;
const { width, height, bleed } = CARD;
const cellWidth = width + bleed * 2;
const cellHeight = height + bleed * 2;
const sheetWidth = cellWidth * COLUMNS;
const sheetHeight = cellHeight * ROWS;
/** Room around the cards for the cutting lines. */
const EDGE = 6;

const cuts = (count: number, cell: number) =>
  Array.from({ length: count }, (_, index) => [index * cell + bleed, (index + 1) * cell - bleed]).flat();
const cutLines = [
  ...cuts(COLUMNS, cellWidth).map((x) => `M${x} ${-EDGE}v5M${x} ${sheetHeight + 1}v5`),
  ...cuts(ROWS, cellHeight).map((y) => `M${-EDGE} ${y}h5M${sheetWidth + 1} ${y}h5`),
].join("");

/**
 * Two A4 pages, seen only when printing: eight fronts, then eight backs. The layout is centred and every
 * card is the same, so fronts and backs line up whichever edge the paper is turned over.
 */
export function PrintSheet({ qr }: { qr: { d: string; size: number } }) {
  return (
    <div className={styles.sheets} aria-hidden data-print-sheets>
      <svg width="0" height="0" className={styles.symbols} focusable="false">
        <symbol id="card-front" viewBox={WITH_BLEED}>
          <FrontArt id="card-print" />
        </symbol>
        <symbol id="card-back" viewBox={WITH_BLEED}>
          <BackArt qr={qr} />
        </symbol>
        <symbol id="card-back-nfc" viewBox={WITH_BLEED}>
          <BackArt qr={qr} nfc />
        </symbol>
      </svg>
      {["card-front", "card-back"].map((side) => (
        <div key={side} className={styles.sheet}>
          <svg
            viewBox={`${-EDGE} ${-EDGE} ${sheetWidth + EDGE * 2} ${sheetHeight + EDGE * 2}`}
            style={{ width: `${sheetWidth + EDGE * 2}mm`, height: `${sheetHeight + EDGE * 2}mm` }}
            focusable="false"
          >
            {Array.from({ length: COLUMNS * ROWS }, (_, index) => (
              <use
                key={index}
                href={`#${side}`}
                x={(index % COLUMNS) * cellWidth}
                y={Math.floor(index / COLUMNS) * cellHeight}
                width={cellWidth}
                height={cellHeight}
              />
            ))}
            <path d={cutLines} stroke="#000000" strokeWidth=".1" />
          </svg>
        </div>
      ))}
    </div>
  );
}
