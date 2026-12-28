"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute, Points } from "three";
import { createParticleMaterial } from "../materials/particles";
import { hash } from "../math";
import type { Runtime, ThemeName } from "../runtime";

function createParticles(count: number) {
  const geometry = new BufferGeometry();
  const positions = Array.from({ length: count * 3 }, (_, i) => hash(i * 17 + 5));
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const seeds = Array.from({ length: count }, (_, i) => hash(i * 23 + 7));
  geometry.setAttribute("seed", new Float32BufferAttribute(seeds, 1));
  const points = new Points(geometry, createParticleMaterial());
  points.frustumCulled = false;
  return {
    points,
    update(runtime: Runtime, theme: ThemeName, scale: number) {
      const { uTime, uCenter, uColor, uScale } = points.material.uniforms;
      uTime.value = runtime.time;
      uCenter.value.set(runtime.focus.x, runtime.focus.y + 1, runtime.focus.z + 3);
      uColor.value.set(theme === "dark" ? "#c6ccda" : "#7038f5");
      uScale.value = scale;
    },
    dispose() {
      geometry.dispose();
      points.material.dispose();
    },
  };
}

export function Particles({ runtime, theme, count }: { runtime: Runtime; theme: ThemeName; count: number }) {
  const particles = useMemo(() => createParticles(count), [count]);
  useEffect(() => () => particles.dispose(), [particles]);
  useFrame(({ size, viewport }) => particles.update(runtime, theme, size.height * viewport.dpr * 1.5));
  return <primitive object={particles.points} raycast={() => null} />;
}
