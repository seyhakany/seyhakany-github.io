import {
  DynamicDrawUsage,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Plane,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
  type Camera,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { formations } from "../formations";
import { TILE_COUNT, createTile, type Formation, type FormationContext } from "../formations/types";
import { createTileMaterial } from "../materials/tile";
import { hash, lerp, smoothstep } from "../math";
import type { Runtime, ThemeName } from "../runtime";

/** Share of a transition used to stagger the tiles. */
const STAGGER = 0.55;

type Options = { clearcoat: boolean; segments: number; shadows: boolean };

/** All 600 tiles in one draw call. Every frame is computed from scroll position and time. */
export class TileField {
  readonly mesh: InstancedMesh;
  private readonly glow: InstancedBufferAttribute;
  private readonly from = createTile();
  private readonly to = createTile();
  private readonly context: FormationContext = { time: 0, theme: "dark", focusX: 0, focusZ: 0 };
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly euler = new Euler();
  private readonly scale = new Vector3();
  private readonly raycaster = new Raycaster();
  private readonly plane = new Plane();
  private readonly device = new Vector2();
  private readonly hits = {
    from: { point: new Vector3(), visible: false },
    to: { point: new Vector3(), visible: false },
    ripple: { point: new Vector3(), visible: false },
  };
  private rippleStart = -100;
  private readonly delays = Float32Array.from({ length: TILE_COUNT }, (_, i) => hash(i * 7 + 3));
  private readonly drift = Array.from({ length: TILE_COUNT }, (_, i) => ({
    x: hash(i * 3 + 11) - 0.5,
    y: hash(i * 5 + 17) - 0.35,
    z: hash(i * 9 + 23) - 0.3,
    spin: (hash(i * 13 + 29) - 0.5) * 5,
  }));

  constructor({ clearcoat, segments, shadows }: Options) {
    const geometry = new RoundedBoxGeometry(1, 1, 1, segments, 0.13);
    this.glow = new InstancedBufferAttribute(new Float32Array(TILE_COUNT), 1).setUsage(DynamicDrawUsage);
    geometry.setAttribute("glow", this.glow);
    this.mesh = new InstancedMesh(geometry, createTileMaterial({ clearcoat }), TILE_COUNT);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.instanceColor = new InstancedBufferAttribute(
      new Float32Array(TILE_COUNT * 3),
      3,
    ).setUsage(DynamicDrawUsage);
    this.mesh.castShadow = shadows;
    this.mesh.receiveShadow = shadows;
    // The tiles are always the subject, so testing their bounds would be wasted work.
    this.mesh.frustumCulled = false;
  }

  /** Where a screen position meets the surface of a formation. */
  private project(formation: Formation, x: number, y: number, camera: Camera, out: { point: Vector3; visible: boolean }) {
    const { surface } = formation;
    if (surface.kind === "wall") this.plane.set(this.position.set(0, 0, 1), -surface.z);
    else this.plane.set(this.position.set(0, 1, 0), -surface.y);
    this.raycaster.setFromCamera(this.device.set(x, y), camera);
    out.visible = this.raycaster.ray.intersectPlane(this.plane, out.point) !== null;
  }

  private push(hit: { point: Vector3; visible: boolean }, formation: Formation, x: number, y: number, z: number) {
    if (!hit.visible) return 0;
    const across = x - hit.point.x;
    const along = formation.surface.kind === "wall" ? y - hit.point.y : z - hit.point.z;
    const spread = formation.surface.kind === "wall" ? 0.9 : 3.2;
    return Math.exp(-(across * across + along * along) / spread) * 0.62;
  }

  update(runtime: Runtime, theme: ThemeName, camera: Camera) {
    const { context, from, to, hits } = this;
    const index = Math.min(Math.floor(runtime.stage), formations.length - 2);
    const progress = runtime.stage - index;
    const start = formations[index];
    const end = formations[index + 1];
    const same = start === end;

    context.time = runtime.time;
    context.theme = theme;
    context.focusX = runtime.focus.x;
    context.focusZ = runtime.focus.z;

    const { x: px, y: py, strength } = runtime.pointer;
    this.project(start, px, py, camera, hits.from);
    if (!same) this.project(end, px, py, camera, hits.to);
    const near = progress < 0.5 ? start : end;
    if (runtime.ripple.startedAt !== this.rippleStart) {
      this.rippleStart = runtime.ripple.startedAt;
      this.project(near, runtime.ripple.x, runtime.ripple.y, camera, hits.ripple);
    }
    const age = runtime.time - this.rippleStart;
    const rippling = age < 2.2 && hits.ripple.visible;

    const colors = this.mesh.instanceColor!.array;
    const glows = this.glow.array;

    for (let i = 0; i < TILE_COUNT; i += 1) {
      const delay = this.delays[i] * STAGGER;
      const t = same ? 0 : smoothstep(delay, delay + 1 - STAGGER, progress);
      start.sample(i, context, from);
      let { x, y, z, turn, width, height, depth, r, g, b, glow } = from;
      let wall = start.surface.kind === "wall" ? 1 : 0;
      let push = strength > 0.01 ? this.push(hits.from, start, x, y, z) : 0;

      if (t > 0) {
        end.sample(i, context, to);
        const pushTo = strength > 0.01 ? this.push(hits.to, end, to.x, to.y, to.z) : 0;
        push = lerp(push, pushTo, t);
        wall = lerp(wall, end.surface.kind === "wall" ? 1 : 0, t);
        x = lerp(x, to.x, t);
        y = lerp(y, to.y, t);
        z = lerp(z, to.z, t);
        turn = lerp(turn, to.turn, t);
        width = lerp(width, to.width, t);
        height = lerp(height, to.height, t);
        depth = lerp(depth, to.depth, t);
        r = lerp(r, to.r, t);
        g = lerp(g, to.g, t);
        b = lerp(b, to.b, t);
        glow = lerp(glow, to.glow, t);
      }

      const drift = this.drift[i];
      let flight = Math.sin(Math.PI * t);
      if (runtime.intro < 1) {
        const arrive = smoothstep(delay, delay + 1 - STAGGER, runtime.intro);
        const away = 1 - arrive;
        x += drift.x * 16 * away;
        y += drift.y * 12 * away;
        z += (drift.z * 14 - 3) * away;
        flight = Math.max(flight, away);
      }
      x += drift.x * 4.5 * flight;
      y += drift.y * 4 * flight;
      z += drift.z * 5 * flight;

      let lift = push * strength;
      if (rippling) {
        const point = hits.ripple.point;
        const far = Math.hypot(x - point.x, (y - point.y) * wall, (z - point.z) * (1 - wall));
        const ring = (far - age * 6) / 0.7;
        lift += Math.exp(-ring * ring - age * 1.3) * 0.7;
      }
      this.position.set(x, y + lift * (1 - wall), z + lift * wall);
      this.euler.set(drift.spin * flight, turn + drift.spin * 0.6 * flight, 0);
      this.rotation.setFromEuler(this.euler);
      this.scale.set(width, height, depth);
      this.matrix.compose(this.position, this.rotation, this.scale);
      this.mesh.setMatrixAt(i, this.matrix);

      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
      glows[i] = glow + lift * 0.12;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.glow.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as { dispose(): void }).dispose();
    this.mesh.dispose();
  }
}
