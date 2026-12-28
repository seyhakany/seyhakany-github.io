import { lerp } from "../math";
import {
  ABOUT,
  CONTACT,
  FIRST_PROJECT,
  FIRST_SKILL,
  LAST_PROJECT,
  STAGE_COUNT,
  STUDIO_Z,
  projectPosition,
} from "../stages";

/** Where the camera rests at a stage. Distance is derived from the subject size. */
export type Pose = {
  /** Point the camera looks at. */
  tx: number;
  ty: number;
  tz: number;
  /** Direction from the target towards the camera. */
  dx: number;
  dy: number;
  dz: number;
  /** Size of the subject that has to stay in frame. */
  width: number;
  height: number;
  /** Which side of a wide screen the subject sits on: -1 left, 1 right. */
  side: number;
};

function poseForStage(stage: number): Pose {
  if (stage >= FIRST_PROJECT && stage <= LAST_PROJECT) {
    const { x, y, z } = projectPosition(stage - FIRST_PROJECT);
    const side = x > 0 ? 1 : -1;
    return { tx: x, ty: y, tz: z, dx: -side * 0.34, dy: 0.1, dz: 1, width: 6.4, height: 4.6, side };
  }
  const studio = { tx: 0, ty: 0, tz: STUDIO_Z };
  switch (stage) {
    case ABOUT:
      return { ...studio, ty: -0.9, dx: -0.62, dy: 0.42, dz: 1, width: 9.6, height: 6.4, side: 1 };
    case FIRST_SKILL:
      return { ...studio, dx: 0.12, dy: 0.05, dz: 1, width: 8.8, height: 8, side: -1 };
    case FIRST_SKILL + 1:
      return { ...studio, dx: -0.35, dy: 0.12, dz: 1, width: 8.4, height: 7.2, side: 1 };
    case FIRST_SKILL + 2:
      return { ...studio, dx: 0.35, dy: 0.12, dz: 1, width: 7.8, height: 8, side: -1 };
    case CONTACT:
      return { ...studio, dx: 0.3, dy: 0.12, dz: 1, width: 10, height: 6.8, side: 1 };
    default:
      return { tx: 0, ty: 0, tz: 0, dx: -0.42, dy: 0.16, dz: 1, width: 10.2, height: 7, side: 1 };
  }
}

export const poses: readonly Pose[] = Array.from({ length: STAGE_COUNT }, (_, stage) =>
  poseForStage(stage),
);

/** Ease that settles at each stage so the subject rests while its text is centred. */
export const easeTravel = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Writes the camera pose for a fractional stage into `out`. */
export function samplePose(stage: number, out: Pose): Pose {
  const position = Math.min(Math.max(stage, 0), poses.length - 1);
  const index = Math.min(Math.floor(position), poses.length - 2);
  const t = easeTravel(position - index);
  const from = poses[index];
  const to = poses[index + 1];
  for (const key of Object.keys(from) as (keyof Pose)[]) out[key] = lerp(from[key], to[key], t);
  return out;
}

/**
 * Distance at which a subject fits inside the share of the screen it is given.
 * `fov` is the vertical field of view in degrees.
 */
export function fitDistance(
  width: number,
  height: number,
  fov: number,
  aspect: number,
  share: { width: number; height: number },
) {
  const halfTangent = Math.tan((fov * Math.PI) / 360);
  return Math.max(
    height / (2 * halfTangent * share.height),
    width / (2 * halfTangent * aspect * share.width),
  );
}
