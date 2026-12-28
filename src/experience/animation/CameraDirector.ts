import { Vector3, type PerspectiveCamera } from "three";
import type { PointerTarget } from "../interaction/pointer";
import { clamp, damp } from "../math";
import type { Runtime } from "../runtime";
import { advanceWriting, settleWriting, type Word } from "../formations/writing";
import { STAGE_COUNT, projectPosition } from "../stages";
import { advancePlay, settlePlay } from "./play";
import { easeTravel, fitDistance, poses, samplePose } from "./poses";

const INTRO_SECONDS = 2.2;
const DIVE_SECONDS = 0.75;
/** The visible part of a project's screen, and where its middle is. */
const SCREEN = { width: 5.3, height: 3.3125, y: -0.17, z: 0.106 };

/** True when text sits beside the scene; otherwise it sits below. Matches the CSS. */
export const isWide = (width: number, height: number) => width >= 900 && width / height >= 1.1;

/** Advances the shared runtime once per frame, then places the camera from it. */
export class CameraDirector {
  /** The project whose screen the camera should fly into, or -1. */
  private diveTarget = -1;
  /** What the tiles of the contact section should write, or null for the SK mark. */
  private word: Word | null = null;
  readonly pointer: PointerTarget = { x: 0, y: 0, active: false };
  private readonly pose = { ...poses[0] };
  private readonly target = new Vector3();
  private readonly screen = new Vector3();

  flyTo(project: number) {
    this.diveTarget = project;
  }

  write(word: Word | null) {
    this.word = word;
  }

  press(runtime: Runtime, x: number, y: number) {
    runtime.ripple = { x, y, startedAt: runtime.time };
  }

  /** Shows the nearest stage as a still picture. */
  advanceStill(runtime: Runtime, stage: number) {
    runtime.stage = Math.round(stage);
    runtime.intro = 1;
    runtime.time = 0;
    runtime.delta = 0;
    runtime.pointer.strength = 0;
    settlePlay(runtime.play);
    runtime.writing.next = this.word;
    settleWriting(runtime.writing);
    runtime.dive.amount = 0;
  }

  advance(runtime: Runtime, stage: number, frameDelta: number) {
    const delta = Math.min(frameDelta, 0.1);
    runtime.delta = delta;
    // The scroll spring may overshoot either end of the page by a fraction.
    runtime.stage = clamp(stage, 0, STAGE_COUNT - 1);
    runtime.time += delta;
    runtime.intro = stage > 0.5 ? 1 : clamp(runtime.intro + delta / INTRO_SECONDS);
    advancePlay(runtime.play, runtime.stage, delta);
    runtime.writing.next = this.word;
    advanceWriting(runtime.writing, delta);
    this.advanceDive(runtime, delta);
    const { pointer } = runtime;
    pointer.x = damp(pointer.x, this.pointer.x, 6, delta);
    pointer.y = damp(pointer.y, this.pointer.y, 6, delta);
    pointer.strength = damp(pointer.strength, this.pointer.active ? 1 : 0, 4, delta);
  }

  private advanceDive({ dive }: Runtime, delta: number) {
    const step = delta / DIVE_SECONDS;
    if (this.diveTarget >= 0) dive.index = this.diveTarget;
    dive.amount = clamp(dive.amount + (this.diveTarget >= 0 ? step : -step));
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
    this.target.set(pose.tx, pose.ty, pose.tz);
    const dive = easeTravel(runtime.dive.amount);
    if (dive > 0) {
      const { x, y, z } = projectPosition(runtime.dive.index);
      const halfTangent = Math.tan((camera.fov * Math.PI) / 360);
      // Close enough for the picture to reach past every edge of the window.
      const cover = 0.9 * Math.min(SCREEN.height / (2 * halfTangent), SCREEN.width / (2 * halfTangent * (width / height)));
      this.screen.set(x, y + SCREEN.y, z + SCREEN.z);
      this.target.lerp(this.screen, dive);
      this.screen.z += cover;
      camera.position.lerp(this.screen, dive);
    }
    camera.lookAt(this.target);
    camera.setViewOffset(
      width,
      height,
      wide ? -pose.side * 0.225 * width * (1 - dive) : 0,
      wide ? 0 : 0.2 * height * (1 - dive),
      width,
      height,
    );
    camera.updateMatrixWorld();
    runtime.focus = { x: pose.tx, y: pose.ty, z: pose.tz };
  }
}
