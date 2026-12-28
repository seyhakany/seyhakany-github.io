"use client";

import { useRef, useState } from "react";
import { BrandLogo3D } from "../BrandLogo3D";
import type { LogoScene } from "../logo3d/createLogoScene";
import type { Finish } from "../logo3d/finishes";
import styles from "./guidelines.module.css";

const finishes: { value: Finish; label: string }[] = [
  { value: "brand", label: "Metal" },
  { value: "chrome", label: "Chrome" },
  { value: "glass", label: "Glass" },
];

/** The live 3D logo with its finishes, orbit and build-up. */
export function LogoStage() {
  const scene = useRef<LogoScene | null>(null);
  const [finish, setFinish] = useState<Finish>("brand");
  const [orbit, setOrbit] = useState(true);
  const [available, setAvailable] = useState(true);

  return (
    <>
      <BrandLogo3D
        ref={scene}
        className={styles.stage}
        finish={finish}
        orbit={orbit}
        scrollTurn={0.5}
        onUnavailable={() => setAvailable(false)}
      />
      {available && (
        <div className={styles.controls}>
          <div role="group" aria-label="Finish" className={styles.segments}>
            {finishes.map(({ value, label }) => (
              <button key={value} type="button" aria-pressed={finish === value} onClick={() => setFinish(value)}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" aria-pressed={orbit} onClick={() => setOrbit(!orbit)}>
            Orbit
          </button>
          <button type="button" className={styles.replay} onClick={() => scene.current?.replay()}>
            Replay
          </button>
        </div>
      )}
    </>
  );
}
