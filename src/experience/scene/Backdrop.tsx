"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { type Camera, Color, Fog, Mesh, SphereGeometry } from "three";
import { createBackdropMaterial } from "../materials/backdrop";
import { currentHole } from "@/components/theme/blackHole";
import { damp } from "../math";
import { sampleBackdrop } from "../palette";
import type { Runtime, ThemeName } from "../runtime";

class BackdropSphere {
  readonly mesh = new Mesh(new SphereGeometry(40, 32, 20), createBackdropMaterial());
  readonly fog = new Fog(0x000000, 14, 34);
  private readonly target = { top: new Color(), horizon: new Color(), glow: new Color() };
  private blend = 1;
  private theme: ThemeName | null = null;

  constructor() {
    this.mesh.renderOrder = -10;
    this.mesh.frustumCulled = false;
  }

  update(runtime: Runtime, theme: ThemeName, camera: Camera, still: boolean) {
    const { x, y, z } = runtime.focus;
    const distance = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z);
    this.mesh.position.copy(camera.position);
    // The subject is always straight ahead, so the light pools behind it.
    camera.getWorldDirection(this.mesh.material.uniforms.uForward.value);
    // Ease between themes, unless the change is hidden inside the black hole.
    if (this.theme !== null && this.theme !== theme && !still && !currentHole()) this.blend = 0;
    this.theme = theme;
    this.blend = still ? 1 : damp(this.blend, 1, 3, runtime.delta);
    if (this.blend > 0.995) this.blend = 1;
    sampleBackdrop(theme, runtime.stage, this.target);
    const { uTop, uHorizon, uGlow, uTime } = this.mesh.material.uniforms;
    uTop.value.lerp(this.target.top, this.blend);
    uHorizon.value.lerp(this.target.horizon, this.blend);
    uGlow.value.lerp(this.target.glow, this.blend);
    uTime.value = runtime.time;
    this.fog.color.copy(uHorizon.value);
    this.fog.near = distance + 3;
    this.fog.far = distance + 13;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export function Backdrop({ runtime, theme, still }: { runtime: Runtime; theme: ThemeName; still: boolean }) {
  const [backdrop] = useState(() => new BackdropSphere());

  useEffect(() => () => backdrop.dispose(), [backdrop]);

  useFrame(({ camera }) => {
    backdrop.update(runtime, theme, camera, still);
  });

  return (
    <>
      <primitive object={backdrop.fog} attach="fog" />
      <primitive object={backdrop.mesh} raycast={() => null} />
    </>
  );
}
