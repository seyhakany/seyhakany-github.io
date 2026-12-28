"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { Camera, Color, FramebufferTexture, Mesh, PlaneGeometry, Vector2, Vector3, type WebGLRenderer } from "three";
import { setCanGreet } from "@/components/language/greeting";
import { currentVortex, setVortexScene, type Vortex } from "@/components/theme/vortex";
import { vortexAt } from "../animation/vortex";
import { createVortexMaterial } from "../materials/vortex";
import { sampleBackdrop } from "../palette";
import type { Runtime } from "../runtime";

/** Draws the vortex over the finished picture of the scene, only while one is open. */
class SwirlView {
  private readonly mesh = new Mesh(new PlaneGeometry(2, 2), createVortexMaterial());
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

  render(gl: WebGLRenderer, vortex: Vortex, runtime: Runtime, width: number, height: number) {
        const { swallowed, eye, turned, inward } = vortexAt(performance.now() - vortex.startedAt);
    gl.getDrawingBufferSize(this.size);
    if (this.picture?.image.width !== this.size.x || this.picture.image.height !== this.size.y) {
      this.picture?.dispose();
      this.picture = new FramebufferTexture(this.size.x, this.size.y);
    }
    gl.copyFramebufferToTexture(this.picture);
    sampleBackdrop(vortex.spin > 0 ? "light" : "dark", runtime.stage, this.sky);
    const { uniforms } = this.mesh.material;
    uniforms.uPicture.value = this.picture;
    uniforms.uCentre.value.set(vortex.centre.x / width, 1 - vortex.centre.y / height);
    uniforms.uSize.value.copy(this.size);
    uniforms.uTop.value.copy(this.sky.top);
    uniforms.uHorizon.value.copy(this.sky.horizon);
    uniforms.uSwallowed.value = swallowed;
    uniforms.uEye.value = eye;
    uniforms.uTurned.value = turned;
    uniforms.uSpin.value = vortex.spin;
    uniforms.uTwist.value = inward ? vortex.spin : -vortex.spin;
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

export function Swirl({ runtime, still, draws }: Props) {
  const [view] = useState(() => new SwirlView());
  const gl = useThree((state) => state.gl);
  const get = useThree((state) => state.get);

  useEffect(() => () => view.dispose(), [view]);
  useEffect(() => {
    if (still) return;
    view.prepare(gl);
    const point = new Vector3();
    setVortexScene(() => {
      const { camera, size } = get();
      point.set(runtime.focus.x, runtime.focus.y, runtime.focus.z).project(camera);
      return { x: (point.x * 0.5 + 0.5) * size.width, y: (0.5 - point.y * 0.5) * size.height };
    });
    setCanGreet(true);
    return () => {
      setVortexScene(null);
      setCanGreet(false);
    };
  }, [get, gl, runtime, still, view]);

  // After the scene and its glow have been drawn.
  useFrame(({ scene, camera, size }) => {
    if (draws) gl.render(scene, camera);
    const vortex = currentVortex();
    if (vortex && !still) view.render(gl, vortex, runtime, size.width, size.height);
    else view.rest();
  }, 2);
  return null;
}
