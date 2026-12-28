"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { DirectionalLight } from "three";
import { createStudioEnvironment } from "../materials/studioEnvironment";
import type { Runtime, ThemeName } from "../runtime";

type Props = { runtime: Runtime; theme: ThemeName; shadowMapSize: number };

/** A key light that travels with the visitor, a soft fill, and studio reflections. */
export function Lighting({ runtime, theme, shadowMapSize }: Props) {
  const key = useRef<DirectionalLight>(null);
  const gl = useThree((state) => state.gl);
  const get = useThree((state) => state.get);

  useEffect(() => {
    const environment = createStudioEnvironment(gl);
    const { scene, invalidate } = get();
    scene.environment = environment.texture;
    invalidate();
    return () => {
      scene.environment = null;
      environment.dispose();
    };
  }, [gl, get]);

  useFrame(({ scene }) => {
    if (!key.current) return;
    const { x, y, z } = runtime.focus;
    key.current.position.set(x + 5.5, y + 9, z + 8);
    key.current.target.position.set(x, y - 1, z);
    key.current.target.updateMatrixWorld();
    scene.environmentIntensity = theme === "dark" ? 0.55 : 0.8;
  });

  return (
    <>
      <hemisphereLight args={["#dbe8ff", "#4a5f95", theme === "dark" ? 0.7 : 1.3]} />
      <directionalLight
        key={shadowMapSize}
        ref={key}
        intensity={theme === "dark" ? 2.7 : 2.4}
        color="#fff4e2"
        castShadow={shadowMapSize > 0}
        shadow-mapSize={[shadowMapSize || 1, shadowMapSize || 1]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />
    </>
  );
}
