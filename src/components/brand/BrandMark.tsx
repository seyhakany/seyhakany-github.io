import { useId } from "react";
import geometry from "./geometry.json";

const path = [geometry.s, geometry.k]
  .map((points) => `M${points.map((point) => point.join(" ")).join("L")}Z`)
  .join("");

interface BrandMarkProps {
  /** "brand" uses the purple, blue and cyan gradient. "mono" follows the text colour. */
  tone?: "brand" | "mono";
  /** Leave out when the mark sits next to the name or inside a labelled link. */
  title?: string;
  className?: string;
}

/** The flat SK mark: the official logo. */
export function BrandMark({ tone = "brand", title, className }: BrandMarkProps) {
  const id = useId();
  return (
    <svg
      className={className}
      viewBox={`0 0 ${geometry.width} ${geometry.height}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {tone === "brand" && (
        <linearGradient id={id} x1="8" y1="-7" x2="86" y2="71" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7038f5" />
          <stop offset=".55" stopColor="#2f6bff" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      )}
      <path d={path} fill={tone === "brand" ? `url(#${id})` : "currentColor"} />
    </svg>
  );
}

/** The outlined wordmark, for lockups where the name is part of the logo. */
export function BrandWordmark({ className }: { className?: string }) {
  const { d, width, ascent, descent } = geometry.wordmark;
  return (
    <svg
      className={className}
      viewBox={`0 ${-ascent} ${width} ${ascent + descent}`}
      role="img"
      aria-label="Seyhakany Chheng"
      focusable="false"
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
}
