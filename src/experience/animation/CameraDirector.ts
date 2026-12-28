import type { PerspectiveCamera } from "three";
import type { PointerTarget } from "../interaction/pointer";
import { clamp, damp } from "../math";
import type { Runtime } from "../runtime";
import { STAGE_COUNT } from "../stages";
import { advancePlay, settlePlay } from "./play";
import { fitDistance, poses, samplePose } from "./poses";

const INTRO_SECONDS = 2.2;

/** True when text sits beside the scene; otherwise it sits below. Matches the CSS. */
export const isWide = (width: number, height: number) => width >= 900 && width / height >= 1.1;

/** Advances the shared runtime once per frame, then places the camera from it. */
export class CameraDirector {
  readonly pointer: PointerTarget = { x: 0, y: 0, active: false };
  private readonly pose = { ...poses[0] };

  press(runtime: Runtime, x: number, y: number) {
    runtime.ripple = { x, y, startedAt: runtime.time };
  }

  /** Shows the nearest stage as a still picture. */
  advanceStill(runtime: Runtime, stage: number) {
    runtime.stage = Math.round(stage);
    runtime.intro = 1;
    runtime.time = 0;
    runtime.pointer.strength = 0;
    settlePlay(runtime.play);
  }

  advance(runtime: Runtime, stage: number, frameDelta: number) {
    const delta = Math.min(frameDelta, 0.1);
    runtime.delta = delta;
    // The scroll spring may overshoot either end of the page by a fraction.
    runtime.stage = clamp(stage, 0, STAGE_COUNT - 1);
    runtime.time += delta;
    runtime.intro = stage > 0.5 ? 1 : clamp(runtime.intro + delta / INTRO_SECONDS);
    advancePlay(runtime.play, runtime.stage, delta);
    const { pointer } = runtime;
    pointer.x = damp(pointer.x, this.pointer.x, 6, delta);
    pointer.y = damp(pointer.y, this.pointer.y, 6, delta);
    pointer.strength = damp(pointer.strength, this.pointer.active ? 1 : 0, 4, delta);
  }

  frame(runtime: Runtime, camera: PerspectiveCamera, width: number, height: number) {
    const pose = samplePose(runtime.stage, this.pose);
    const wide = isWide(width, height);
    const share = wide ? { width: 0.5, height: 0.8 } : { width: 0.92, height: 0.46 };
    const distance = fitDistance(pose.width, pose.height, camera.fov, width / height, share);
    const scale = distance / Math.hypot(pose.dx, pose.dy, pose.dz);
    // Leaning with the pointer gives parallax without moving the subject off its mark.
    const lean = runtime.pointer.strength * 0.09 * distance;
    camera.position.set(
      pose.tx + pose.dx * scale + runtime.pointer.x * lean,
      pose.ty + pose.dy * scale + runtime.pointer.y * lean * 0.6,
      pose.tz + pose.dz * scale + (1 - runtime.intro) ** 3 * 6,
    );
    camera.lookAt(pose.tx, pose.ty, pose.tz);
    camera.setViewOffset(
      width,
      height,
      wide ? -pose.side * 0.225 * width : 0,
      wide ? 0 : 0.2 * height,
      width,
      height,
    );
    camera.updateMatrixWorld();
    runtime.focus = { x: pose.tx, y: pose.ty, z: pose.tz };
  }
}
