import { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, ShapeGeometry, type Texture } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Reading } from "../animation/Reading";
import { clamp, damp, smoothstep } from "../math";
import type { Runtime } from "../runtime";
import { FIRST_PROJECT, projectPosition } from "../stages";

const WIDTH = 1.24;
const HEIGHT = (WIDTH * 844) / 390;
const CORNER = 0.17;
const BORDER = 0.055;
const MAX_YAW = 2.6;
const MAX_PITCH = 0.6;

function roundedPlane(width: number, height: number, radius: number) {
  const [x, y] = [width / 2, height / 2];
  const shape = new Shape()
    .moveTo(-x + radius, -y)
    .lineTo(x - radius, -y)
    .quadraticCurveTo(x, -y, x, -y + radius)
    .lineTo(x, y - radius)
    .quadraticCurveTo(x, y, x - radius, y)
    .lineTo(-x + radius, y)
    .quadraticCurveTo(-x, y, -x, y - radius)
    .lineTo(-x, -y + radius)
    .quadraticCurveTo(-x, -y, -x + radius, -y);
  const geometry = new ShapeGeometry(shape, 8);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  }
  return geometry;
}

/** Geometry and body material shared by every phone. */
export class PhoneParts {
  readonly body = new RoundedBoxGeometry(WIDTH + BORDER * 2, HEIGHT + BORDER * 2, 0.15, 5, 0.075);
  readonly face = roundedPlane(WIDTH, HEIGHT, CORNER);
  readonly bodyMaterial = new MeshStandardMaterial({ color: "#2a2f63", metalness: 0.95, roughness: 0.2, envMapIntensity: 1.8 });

  dispose() {
    for (const part of [this.body, this.face, this.bodyMaterial]) part.dispose();
  }
}

/** The mobile version of a project's site, standing in front of its big screen. */
export class PhoneModel {
  readonly group = new Group();
  readonly stage: number;
  private readonly material = new MeshBasicMaterial({ color: "#10153c" });
  private readonly rest;
  private readonly side: number;
  private readonly reading = new Reading(1.2);
  private readonly turn = { yaw: 0, pitch: 0 };
  private readonly held = { yaw: 0, pitch: 0, active: false };

  constructor(private readonly index: number, parts: PhoneParts) {
    this.stage = FIRST_PROJECT + index;
    this.rest = projectPosition(index);
    // On the side away from the text.
    this.side = Math.sign(this.rest.x);
    const body = new Mesh(parts.body, parts.bodyMaterial);
    body.castShadow = true;
    const face = new Mesh(parts.face, this.material);
    face.position.z = 0.0765;
    this.group.add(body, face);
    this.group.visible = false;
  }

  setTexture(texture: Texture | null) {
    if (texture) {
      // A tall picture shows one screenful at a time.
      const { width, height } = texture.image as { width: number; height: number };
      texture.repeat.y = Math.min(1, (width * HEIGHT) / WIDTH / height);
      texture.offset.y = 1 - texture.repeat.y;
    }
    this.material.map = texture;
    this.material.color.set(texture ? "#ffffff" : "#10153c");
    this.material.needsUpdate = true;
  }

  hold(dx: number, dy: number) {
    this.held.active = true;
    this.held.yaw = clamp(dx * 0.012, -MAX_YAW, MAX_YAW);
    this.held.pitch = clamp(dy * 0.006, -MAX_PITCH, MAX_PITCH);
  }

  letGo() {
    Object.assign(this.held, { yaw: 0, pitch: 0, active: false });
  }

  update(runtime: Runtime, still: boolean) {
    const away = runtime.stage - this.stage;
    this.group.visible = Math.abs(away) < 0.9;
    if (!this.group.visible) return;
    const pace = this.held.active ? 16 : 4;
    this.turn.yaw = still ? this.held.yaw : damp(this.turn.yaw, this.held.yaw, pace, runtime.delta);
    this.turn.pitch = still ? this.held.pitch : damp(this.turn.pitch, this.held.pitch, pace, runtime.delta);
    const { pointer, time } = runtime;
    const float = still ? 0 : Math.sin(time * 0.9 + this.index + 2) * 0.08;
    // Follows the big screen a moment later, so the two read as separate objects.
    const sunk = smoothstep(0.22, 0.8, Math.abs(away)) * 7 + (runtime.dive.index === this.index ? runtime.dive.amount * 6 : 0);
    const { map } = this.material;
    if (map) {
      const scroll = this.reading.advance(Math.abs(away) < 0.5, 1 / map.repeat.y, still ? 0 : runtime.delta);
      map.offset.y = (1 - map.repeat.y) * (1 - scroll);
    }
    const { x, y, z } = this.rest;
    this.group.position.set(x + this.side * 2.4, y - 0.95 - sunk + float, z + 1.05);
    this.group.rotation.set(
      -pointer.y * 0.14 * pointer.strength + this.turn.pitch,
      -this.side * 0.24 + pointer.x * 0.22 * pointer.strength + this.turn.yaw,
      0,
    );
  }

  dispose() {
    this.material.dispose();
  }
}
