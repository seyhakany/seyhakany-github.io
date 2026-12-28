"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { Camera, Color, FramebufferTexture, Mesh, PlaneGeometry, Vector2, Vector3, type WebGLRenderer } from "three";
import { setCanGreet } from "@/components/language/greeting";
import { currentHole, setHoleScene, type Hole } from "@/components/theme/blackHole";
import { holeAt } from "../animation/hole";
import { createBlackHoleMaterial } from "../materials/blackHole";
import { sampleBackdrop } from "../palette";
import type { Runtime } from "../runtime";

/** Draws the black hole over the finished picture of the scene, only while one is open. */
class HoleView {
  private readonly mesh = new Mesh(new PlaneGeometry(2, 2), createBlackHoleMaterial());
  private readonly camera = new Camera();
  private readonly size = new Vector2();
  private readonly sky = { top: new Color(), horizon: new Color(), glow: new Color() };
  private picture: FramebufferTexture | null = null;

  constructor() {
    this.mesh.frustumCulled = false;
  }

  /** Prepares the shader ahead of time, so the first press does not stutter. */
  prepare(gl: WebGLRenderer) {
    void gl.compileAsync(this.mesh, this.camera).catch(() => undefined);
  }

  render(gl: WebGLRenderer, hole: Hole, runtime: Runtime, width: number, height: number) {
    const age = performance.now() - hole.startedAt;
    const { swallowed, size, inward } = holeAt(age);
    gl.getDrawingBufferSize(this.size);
    if (this.picture?.image.width !== this.size.x || this.picture.image.height !== this.size.y) {
      this.picture?.dispose();
      this.picture = new FramebufferTexture(this.size.x, this.size.y);
    }
    gl.copyFramebufferToTexture(this.picture);
    sampleBackdrop(hole.spin > 0 ? "light" : "dark", runtime.stage, this.sky);
    const { uniforms } = this.mesh.material;
    uniforms.uPicture.value = this.picture;
    uniforms.uCentre.value.set(hole.centre.x / width, 1 - hole.centre.y / height);
    uniforms.uSize.value.copy(this.size);
    uniforms.uTop.value.copy(this.sky.top);
    uniforms.uHorizon.value.copy(this.sky.horizon);
    uniforms.uSwallowed.value = swallowed;
    uniforms.uHole.value = size;
    uniforms.uSpin.value = hole.spin;
    uniforms.uTwist.value = inward ? hole.spin : -hole.spin;
    uniforms.uTime.value = age / 1000;
    gl.render(this.mesh, this.camera);
  }

  /** The picture is as large as the screen, so its memory is given back. */
  rest() {
    this.picture?.dispose();
    this.picture = null;
  }

  dispose() {
    this.rest();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

type Props = {
  runtime: Runtime;
  still: boolean;
  /** Whether this component also has to draw the scene, because no effect does. */
  draws: boolean;
};

export function BlackHole({ runtime, still, draws }: Props) {
  const [view] = useState(() => new HoleView());
  const gl = useThree((state) => state.gl);
  const get = useThree((state) => state.get);

  useEffect(() => () => view.dispose(), [view]);
  useEffect(() => {
    if (still) return;
    view.prepare(gl);
    const point = new Vector3();
    setHoleScene(() => {
      const { camera, size } = get();
      point.set(runtime.focus.x, runtime.focus.y, runtime.focus.z).project(camera);
      return { x: (point.x * 0.5 + 0.5) * size.width, y: (0.5 - point.y * 0.5) * size.height };
    });
    setCanGreet(true);
    return () => {
      setHoleScene(null);
      setCanGreet(false);
    };
  }, [get, gl, runtime, still, view]);

  // After the scene and its glow have been drawn.
  useFrame(({ scene, camera, size }) => {
    if (draws) gl.render(scene, camera);
    const hole = currentHole();
    if (hole && !still) view.render(gl, hole, runtime, size.width, size.height);
    else view.rest();
  }, 2);
  return null;
}
