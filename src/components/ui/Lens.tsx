"use client";
import { useEffect, useState, type RefObject } from "react";
import { createRefractionMap } from "./refraction";
import styles from "./Glass.module.css";

export type Lens = { width: number; height: number; map: string };

/** Only Chromium applies SVG filters to what is behind an element. Others get frosted glass. */
const canRefract = () => "userAgentData" in navigator;

/** Measures an element and draws the bend of its edge, or returns null where that is unsupported. */
export function useLens(ref: RefObject<HTMLElement | null>, radius: number, bezel: number) {
  const [lens, setLens] = useState<Lens | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !canRefract()) return;
    let timer = 0;
    const measure = () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (!width || !height) return;
      const map = createRefractionMap(width, height, radius, bezel);
      setLens(map ? { width, height, map } : null);
    };
    const observer = new ResizeObserver(() => {
      // Wait for expanding content to settle before redrawing the edge.
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 120);
    });
    observer.observe(element);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [bezel, radius, ref]);
  return lens;
}

type LensFilterProps = {
  id: string;
  lens: Lens;
  /** How far the edge moves what is behind it, in pixels. */
  bend: number;
  frost?: number;
  saturation?: number;
  /** Below 1 darkens what is behind, for light text on clear glass. */
  brightness?: number;
};

export function LensFilter({ id, lens, bend, frost = 5, saturation = 1.5, brightness = 1 }: LensFilterProps) {
  return (
    <svg className={styles.filter} aria-hidden>
      <filter
        id={id}
        x="0"
        y="0"
        width={lens.width}
        height={lens.height}
        filterUnits="userSpaceOnUse"
        primitiveUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={lens.map}
          x="0"
          y="0"
          width={lens.width}
          height={lens.height}
          preserveAspectRatio="none"
          result="map"
        />
        <feGaussianBlur in="SourceGraphic" stdDeviation={frost} result="frosted" />
        <feDisplacementMap
          in="frosted"
          in2="map"
          scale={-bend}
          xChannelSelector="R"
          yChannelSelector="G"
          result="bent"
        />
        <feColorMatrix in="bent" type="saturate" values={String(saturation)} />
        {brightness !== 1 && (
          <feComponentTransfer>
            <feFuncR type="linear" slope={brightness} />
            <feFuncG type="linear" slope={brightness} />
            <feFuncB type="linear" slope={brightness} />
          </feComponentTransfer>
        )}
      </filter>
    </svg>
  );
}
