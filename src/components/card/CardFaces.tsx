import type { ReactNode } from "react";
import geometry from "@/components/brand/geometry.json";
import { CARD, contacts } from "@/content/card";
import { person } from "@/content/portfolio";
import { icons } from "./icons";
import styles from "./card.module.css";

// Both faces are drawn in millimetres, so the screen, the A4 sheet and the print shop get the same card.
const { width, height, bleed } = CARD;
const MARGIN = 6;
const TRIMMED = `0 0 ${width} ${height}`;
export const WITH_BLEED = `${-bleed} ${-bleed} ${width + bleed * 2} ${height + bleed * 2}`;

const markPath = [geometry.s, geometry.k].map((points) => `M${points.map((point) => point.join(" ")).join("L")}Z`).join("");
const MARK_ON_FRONT = "translate(27 -14.5) scale(.8)";

/** Reaches past the bleed, so rounding in a PDF leaves no line along the edge. */
const OVER = bleed + 2;
const Ground = ({ fill }: { fill: string }) => (
  <rect x={-OVER} y={-OVER} width={width + OVER * 2} height={height + OVER * 2} fill={fill} />
);

/** The mark in its gradient. Drawn as a group, so the live card can lay moving light over it. */
export function FrontArt({ id, light }: { id: string; light?: ReactNode }) {
  const word = 50 / geometry.wordmark.width;
  return (
    <>
      <linearGradient id={id} x1="8" y1="-7" x2="86" y2="71" gradientUnits="userSpaceOnUse">
        <stop stopColor="#7038f5" />
        <stop offset=".55" stopColor="#2f6bff" />
        <stop offset="1" stopColor="#22d3ee" />
      </linearGradient>
      <Ground fill="#070a20" />
      <g transform={MARK_ON_FRONT}>
        <path d={markPath} fill={`url(#${id})`} data-foil />
        {light}
      </g>
      <path d={geometry.wordmark.d} transform={`translate(${MARGIN} 43.5) scale(${word})`} fill="#ffffff" />
      <text x={MARGIN} y={height - MARGIN} className={styles.role} fill="#c6ccda">
        {person.role}
      </text>
    </>
  );
}

export const FrontLight = ({ fill }: { fill: string }) => <path d={markPath} fill={fill} data-light />;

const QR_SIZE = 25;
const ROW = 5.1;

/** `nfc` is for cards with a chip, which open the same page when a phone touches them. */
export function BackArt({ qr, nfc = false }: { qr: { d: string; size: number }; nfc?: boolean }) {
  const left = width - MARGIN - QR_SIZE;
  const bottom = height - MARGIN;
  // Scanners need four empty modules around the code.
  const under = MARGIN + QR_SIZE + 5.2;
  return (
    <>
      <Ground fill="#c6ccda" />
      <path d={markPath} transform={`translate(${MARGIN} ${MARGIN}) scale(.12)`} fill="#070a20" />
      {contacts.map(({ id, printed }, index) => {
        const y = bottom - (contacts.length - 1 - index) * ROW;
        return (
          <g key={id} fill="#070a20">
            <path d={icons[id]} transform={`translate(${MARGIN} ${y - 2.55}) scale(.133)`} />
            <text x={MARGIN + 5} y={y} className={styles.detail}>
              {printed}
            </text>
          </g>
        );
      })}
      <text x={left} y={under} className={styles.caption} fill="#070a20">
        {nfc ? "Tap or scan to" : "Scan to save"}
      </text>
      <text x={left} y={under + 3.2} className={styles.caption} fill="#070a20">
        {nfc ? "save my contact" : "my contact"}
      </text>
      <path
        d={qr.d}
        transform={`translate(${left} ${MARGIN}) scale(${QR_SIZE / qr.size})`}
        fill="#070a20"
        shapeRendering="crispEdges"
        data-qr
      />
    </>
  );
}

export const CardFace = ({ children }: { children: ReactNode }) => (
  <svg viewBox={TRIMMED} className={styles.art} aria-hidden focusable="false">
    {children}
  </svg>
);
