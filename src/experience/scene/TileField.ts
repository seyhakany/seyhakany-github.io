import {
  Color,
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
  type PerspectiveCamera,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { formations } from "../formations";
import { TILE_COUNT, createTile, type Formation, type FormationContext } from "../formations/types";
import { createTileMaterial } from "../materials/tile";
import { createWriting, type Word } from "../formations/writing";
import { BURST_SECONDS, burstAmount } from "../animation/play";
import { CONTACT, HOME } from "../stages";
import { currentGreeting } from "@/components/language/greeting";
import { greetingAt } from "../animation/greeting";
import { isWide } from "../animation/CameraDirector";
import { hash, lerp, smoothstep } from "../math";
import type { Runtime, ThemeName } from "../runtime";

/** Seconds a painted tile keeps its colour. */
const PAINT_SECONDS = 2.6;
const brand = ["#7038f5", "#2f6bff", "#22d3ee"].map((hex) => new Color(hex));

/** Share of a transition used to stagger the tiles. */
const STAGGER = 0.55;

/** Distance of a greeting from the camera, which is in front of everything else. */
const GREETING_DISTANCE = 6.5;

type Options = { clearcoat: boolean; segments: number; shadows: boolean };

/** All 600 tiles in one draw call. Every frame is computed from scroll position and time. */
export class TileField {
  readonly mesh: InstancedMesh;
  private readonly glow: InstancedBufferAttribute;
  private readonly from = createTile();
  private readonly to = createTile();
  private readonly context: FormationContext = { time: 0, theme: "dark", focusX: 0, focusZ: 0, spins: [], steps: [], writing: createWriting() };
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
  /** Fresh paint on each tile of the first screen, from 1 down to 0, and its colour. */
  private readonly paint = new Float32Array(TILE_COUNT);
  private readonly paintColors = new Float32Array(TILE_COUNT * 3);
  private readonly brush = new Color();
  private wordWidth = 1;
  private readonly letter = new Vector3();
  private readonly upright = new Quaternion();
  private readonly tumble = new Quaternion();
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

  /** Fits a greeting into the part of the screen that belongs to the scene. */
  private greetingScale({ places }: Word, camera: PerspectiveCamera) {
    const { view } = camera;
    const wide = view ? isWide(view.fullWidth, view.fullHeight) : camera.aspect > 1.1;
    const visible = 2 * GREETING_DISTANCE * Math.tan((camera.fov * Math.PI) / 360);
    const half = places.reduce((most, { x, y }) => ({ x: Math.max(most.x, Math.abs(x)), y: Math.max(most.y, Math.abs(y)) }), { x: 0.5, y: 0.5 });
    this.wordWidth = half.x * 2;
    return Math.min((visible * camera.aspect * (wide ? 0.44 : 0.84)) / this.wordWidth, (visible * (wide ? 0.46 : 0.3)) / (half.y * 2));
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

    context.spins = runtime.play.spins;
    context.steps = runtime.play.steps;
    context.writing = runtime.writing;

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

    const { burst } = runtime.play;
    const burstAge = runtime.time - burst.startedAt;
    const bursting = burstAge < BURST_SECONDS && Math.abs(runtime.stage - CONTACT) < 0.6;

    const painting = runtime.stage < HOME + 0.6;
    const drying = runtime.delta / PAINT_SECONDS;
    // The brush runs through the brand colours as it goes.
    const hue = (runtime.time * 0.5) % 3;
    const shade = Math.floor(hue);
    this.brush.lerpColors(brand[shade], brand[(shade + 1) % 3], hue - shade);

    const greeting = runtime.delta > 0 ? currentGreeting() : null;
    const greetingAge = greeting ? performance.now() - greeting.startedAt : 0;
    const letterScale = greeting ? this.greetingScale(greeting.word, camera as PerspectiveCamera) : 0;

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

      if (bursting) {
        const amount = burstAmount(burstAge, this.delays[i]);
        const reach = 1.4 + this.delays[i] * 1.6;
        x += ((x - burst.x) * 0.55 + drift.x * 5) * reach * 0.5 * amount;
        y += ((y - burst.y) * 0.55 + drift.y * 4) * reach * 0.5 * amount;
        z += (drift.z + 0.35) * 5 * amount;
        glow += amount * 0.35;
        flight = Math.max(flight, amount);
      }

      let lift = push * strength;
      if (painting) {
        // Pressed in under the pointer, with a trail of colour that dries behind it.
        const wet = Math.min(1, lift * 2.2) * runtime.intro;
        if (wet > this.paint[i]) {
          this.paint[i] = wet;
          this.brush.toArray(this.paintColors, i * 3);
        } else this.paint[i] = Math.max(0, this.paint[i] - drying);
        const cover = smoothstep(0, 0.7, this.paint[i]) * (1 - t);
        r = lerp(r, this.paintColors[i * 3], cover);
        g = lerp(g, this.paintColors[i * 3 + 1], cover);
        b = lerp(b, this.paintColors[i * 3 + 2], cover);
        glow += cover * 0.35;
        lift *= lerp(-0.75, 1, t);
      }
      if (rippling) {
        const point = hits.ripple.point;
        const far = Math.hypot(x - point.x, (y - point.y) * wall, (z - point.z) * (1 - wall));
        const crest = (far - age * 6) / 0.7;
        lift += Math.exp(-crest * crest - age * 1.3) * 0.7;
      }
      this.position.set(x, y + lift * (1 - wall), z + lift * wall);
      this.euler.set(drift.spin * flight, turn + drift.spin * 0.6 * flight, 0);
      this.rotation.setFromEuler(this.euler);
      this.scale.set(width, height, depth);
      const up = greeting ? greetingAt(greetingAge, i) : 0;
      if (greeting && up > 0) {
        const spot = greeting.word.places[i];
        const wave = Math.sin(greetingAge * 0.006 - (spot?.x ?? 0) * 0.9);
        // Tiles the word has no use for circle around it as small sparks.
        const orbit = i * 2.4 + greetingAge * 0.0012;
        const far = this.wordWidth * (0.5 + this.delays[i] * 0.14);
        this.letter
          .set(spot ? spot.x : Math.cos(orbit) * far, spot ? spot.y : Math.sin(orbit) * far * 0.42, spot ? wave * 0.35 : Math.sin(orbit) * 1.5)
          .multiplyScalar(letterScale);
        this.letter.z -= GREETING_DISTANCE;
        this.letter.applyMatrix4(camera.matrixWorld);
        this.position.lerp(this.letter, up);
        this.position.y += Math.sin(Math.PI * up) * 0.8;
        this.euler.set(drift.spin * (1 - up) * 1.6, (1 - up) * drift.spin * 2, 0);
        this.upright.copy(camera.quaternion).multiply(this.tumble.setFromEuler(this.euler));
        this.rotation.slerp(this.upright, up);
        const side = letterScale * (spot ? greeting.word.size : 0.07);
        this.scale.lerp(this.letter.set(side, side, spot ? letterScale * 0.5 : side), up);
        const tint = spot?.color ?? brand[i % 3];
        r = lerp(r, tint.r, up);
        g = lerp(g, tint.g, up);
        b = lerp(b, tint.b, up);
        glow = lerp(glow, 0.2 + Math.max(0, wave) * 0.25, up);
      }
      this.matrix.compose(this.position, this.rotation, this.scale);
      this.mesh.setMatrixAt(i, this.matrix);

      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
      glows[i] = glow + Math.abs(lift) * 0.12;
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
