"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { NeutralToneMapping, PCFShadowMap } from "three";
import { isCovered, subscribe } from "@/components/project/projectStore";
import styles from "./Experience.module.css";
import { observeStages } from "./interaction/observeStages";
import { FrameRateGuard } from "./quality/FrameRateGuard";
import { detectTier, lowerTier, qualitySettings, type QualityTier } from "./quality/tiers";
import { createRuntime, type Runtime, type SceneInputs } from "./runtime";
import { Backdrop } from "./scene/Backdrop";
import { BlackHole } from "./scene/BlackHole";
import { Bloom } from "./scene/Bloom";
import { Director } from "./scene/Director";
import { Lighting } from "./scene/Lighting";
import { Particles } from "./scene/Particles";
import { Playthings } from "./scene/Playthings";
import { ProjectPhones } from "./scene/ProjectPhones";
import { ProjectScreens } from "./scene/ProjectScreens";
import { Tiles } from "./scene/Tiles";
import { STAGE_COUNT } from "./stages";

export type SceneCanvasProps = SceneInputs & {
  onReady: () => void;
  onLost: () => void;
};

/** Links the scene to page-level events: section visibility, theme and context loss. */
function SceneEvents({ runtime, theme, onReady, onLost }: Pick<SceneCanvasProps, "theme" | "onReady" | "onLost"> & { runtime: Runtime }) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const frames = useRef(0);

  useEffect(() => observeStages(runtime.nearStages, () => invalidate()), [invalidate, runtime]);
  useEffect(() => invalidate(), [invalidate, theme]);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [gl, onLost]);

  useFrame(() => {
    if (frames.current > 1) return;
    frames.current += 1;
    // The second frame proves that the first one compiled and drew.
    if (frames.current === 2) onReady();
    else invalidate();
  });
  return null;
}

export default function SceneCanvas({ stage, theme, reducedMotion, onReady, onLost }: SceneCanvasProps) {
  const labelRef = useRef<HTMLDivElement>(null);
  const [runtime] = useState(() => createRuntime(STAGE_COUNT));
  const [tier, setTier] = useState<QualityTier>(detectTier);
  const quality = qualitySettings[tier];
  const [tooSlow, setTooSlow] = useState(false);
  const reduceQuality = useCallback(() => setTier((current) => lowerTier(current) ?? current), []);
  const stopMovement = useCallback(() => {
    setTier("low");
    setTooSlow(true);
  }, []);
  // Without movement the scene shows one still picture per section, drawn on demand.
  const still = reducedMotion || tooSlow;
  // A project's page hides the scene completely, so there is nothing to draw.
  const covered = useSyncExternalStore(subscribe, isCovered, () => false);
  useEffect(() => {
    // Lets the page leave out hints about things that only happen in motion.
    document.documentElement.toggleAttribute("data-still", still);
  }, [still]);

  useEffect(() => {
    document.documentElement.dataset.quality = tier;
  }, [tier]);

  return (
    <>
      <Canvas
        aria-hidden
        frameloop={still || covered ? "demand" : "always"}
        dpr={[1, quality.maxPixelRatio]}
        shadows={{ enabled: quality.shadowMapSize > 0, type: PCFShadowMap }}
        gl={{ antialias: tier !== "low", powerPreference: "high-performance", toneMapping: NeutralToneMapping }}
        camera={{ fov: 32, near: 0.5, far: 60 }}
        eventSource={document.documentElement}
        eventPrefix="client"
      >
        <Director runtime={runtime} stage={stage} reducedMotion={still} />
        <Backdrop runtime={runtime} theme={theme} still={still} />
        <Lighting runtime={runtime} theme={theme} shadowMapSize={quality.shadowMapSize} />
        <Tiles runtime={runtime} theme={theme} quality={quality} />
        <ProjectScreens runtime={runtime} still={still} />
        <ProjectPhones runtime={runtime} still={still} />
        <Playthings runtime={runtime} still={still} labelRef={labelRef} />
        <Particles runtime={runtime} theme={theme} count={quality.particles} />
        {quality.bloom && <Bloom enabled={theme === "dark"} />}
        <BlackHole runtime={runtime} still={still} draws={!quality.bloom} />
        {!still && !covered && <FrameRateGuard onStruggling={reduceQuality} onHopeless={stopMovement} />}
        <SceneEvents runtime={runtime} theme={theme} onReady={onReady} onLost={onLost} />
      </Canvas>
      <div ref={labelRef} className={styles.role} aria-hidden data-role-label />
    </>
  );
}
