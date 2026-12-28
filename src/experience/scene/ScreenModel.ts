import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Color, Float32BufferAttribute, type Texture, type Vector2 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Project } from "@/content/portfolio";
import { createScreenMaterial } from "../materials/screen";
import { easeTravel } from "../animation/poses";
import { Reading } from "../animation/Reading";
import { clamp, damp, smoothstep } from "../math";
import type { Runtime } from "../runtime";
import { FIRST_PROJECT, projectPosition } from "../stages";

const SCREEN_RATIO = 800 / 1280;
const MAX_YAW = 1.15;
const MAX_PITCH = 0.45;
const DOTS = ["#7038f5", "#2f6bff", "#22d3ee"];

/** The three window buttons as one mesh with a colour per dot. */
function createDotsGeometry() {
  const dots = DOTS.map((hex, index) => {
    const dot = new SphereGeometry(0.06, 16, 12);
    dot.scale(1, 1, 0.4).translate(-2.5 + index * 0.22, 1.7, 0.105);
    const { r, g, b } = new Color(hex);
    const values = Array.from({ length: dot.attributes.position.count }, () => [r, g, b]).flat();
    dot.setAttribute("color", new Float32BufferAttribute(values, 3));
    return dot;
  });
  const merged = mergeGeometries(dots);
  for (const dot of dots) dot.dispose();
  return merged;
}

/** Geometry and materials shared by every screen. */
export class ScreenParts {
  readonly body = new RoundedBoxGeometry(5.46, 3.84, 0.2, 4, 0.1);
  readonly face = new PlaneGeometry(5.3, 3.3125);
  readonly dots = createDotsGeometry();
  readonly bodyMaterial = new MeshStandardMaterial({ color: "#1a2154", metalness: 0.9, roughness: 0.22, envMapIntensity: 1.6 });
  readonly dotsMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });

  dispose() {
    this.body.dispose();
    this.face.dispose();
    this.dots.dispose();
    this.bodyMaterial.dispose();
    this.dotsMaterial.dispose();
  }
}

/** One project's window: it assembles on arrival, follows the pointer and lifts on hover. */
export class ScreenModel {
  readonly group = new Group();
  readonly stage: number;
  private readonly material;
  private readonly rest;
  private readonly reading = new Reading(0);
  private hovered = false;
  /** Turned by the visitor's hand, in radians. Springs back when let go. */
  private readonly turn = { yaw: 0, pitch: 0 };
  private readonly held = { yaw: 0, pitch: 0, active: false };

  constructor(project: Project, private readonly index: number, parts: ScreenParts) {
    this.stage = FIRST_PROJECT + index;
    this.rest = projectPosition(index);
    this.material = createScreenMaterial(null, project.colors[0]);
    const body = new Mesh(parts.body, parts.bodyMaterial);
    body.castShadow = true;
    body.receiveShadow = true;
    const face = new Mesh(parts.face, this.material);
    face.position.set(0, -0.17, 0.106);
    this.group.add(body, new Mesh(parts.dots, parts.dotsMaterial), face);
    this.group.visible = false;
  }

  setTexture(texture: Texture | null) {
    this.material.uniforms.uMap.value = texture;
    if (!texture) return;
    // A tall picture shows one screenful at a time.
    const { width, height } = texture.image as { width: number; height: number };
    this.material.uniforms.uWindow.value = Math.min(1, (width * SCREEN_RATIO) / height);
  }

  setHover(hovered: boolean, uv?: Vector2) {
    this.hovered = hovered;
    if (uv) this.material.uniforms.uPointer.value.copy(uv);
  }

  /** Turns the screen by a drag of this many pixels. */
  hold(dx: number, dy: number) {
    this.held.active = true;
    this.held.yaw = clamp(dx * 0.006, -MAX_YAW, MAX_YAW);
    this.held.pitch = clamp(dy * 0.004, -MAX_PITCH, MAX_PITCH);
  }

  letGo() {
    Object.assign(this.held, { yaw: 0, pitch: 0, active: false });
  }

  update(runtime: Runtime, still: boolean) {
    const away = runtime.stage - this.stage;
    this.group.visible = Math.abs(away) < 0.9;
    if (!this.group.visible) return;

    const { uReveal, uHover, uTime, uMap, uWindow, uScroll } = this.material.uniforms;
    const dive = runtime.dive.index === this.index ? easeTravel(runtime.dive.amount) : 0;
    uReveal.value = uMap.value ? Math.max(dive, 1 - smoothstep(0.12, 0.8, Math.abs(away))) : 0;
    // Back to the top before the camera arrives, because the project's page starts there too.
    uScroll.value = this.reading.advance(Math.abs(away) < 0.5, 1 / uWindow.value, still ? 0 : runtime.delta) * (1 - dive);
    uTime.value = runtime.time;
    uHover.value = still ? 0 : damp(uHover.value, this.hovered ? 1 : 0, 7, runtime.delta);

    const { x, y, z } = this.rest;
    const { pointer, time } = runtime;
    const float = still ? 0 : Math.sin(time * 0.7 + this.index) * 0.07;
    // Screens rise out of the floor on arrival and sink back into it on departure.
    const sunk = smoothstep(0.35, 0.9, Math.abs(away)) * 6.5 * (1 - dive);
    this.group.position.set(x, y - sunk + (float + uHover.value * 0.1) * (1 - dive), z + uHover.value * 0.35 * (1 - dive));
    const pace = this.held.active ? 16 : 4.5;
    // Still pictures have no time to move through, so the screen goes straight to the hand.
    this.turn.yaw = still ? this.held.yaw : damp(this.turn.yaw, this.held.yaw, pace, runtime.delta);
    this.turn.pitch = still ? this.held.pitch : damp(this.turn.pitch, this.held.pitch, pace, runtime.delta);
    this.group.rotation.set(
      (-pointer.y * 0.1 * pointer.strength + this.turn.pitch) * (1 - dive),
      ((x > 0 ? -0.1 : 0.1) + pointer.x * 0.16 * pointer.strength + away * 0.5 + this.turn.yaw) * (1 - dive),
      0,
    );
  }

  dispose() {
    this.material.dispose();
  }
}
