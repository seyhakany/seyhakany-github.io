import {
  Color,
  DirectionalLight,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  type WebGLRenderer,
} from "three";
import { palette } from "./finishes";

/** x, y, z, width, height, roll in degrees, colour, brightness. Panels face the origin. */
const panels: [number, number, number, number, number, number, string, number][] = [
  /* In front: a wide soft wall for the flat faces, crossed by 45 degree bars. */
  [0, 0, 11, 22, 18, 0, "#dbe3ff", 0.4],
  [-4.6, 0.2, 9.5, 1.3, 26, -45, "#ffffff", 1.5],
  [-2.2, -0.4, 9.4, 0.35, 26, -45, "#ffffff", 2.3],
  [2.4, 0, 9.3, 1.6, 26, -45, "#ffffff", 0.95],
  /* Around: colour for the chamfers and the orbit. */
  [0, 8, 2, 10, 3, 0, "#ffffff", 7],
  [-8, 1, 2, 3, 9, 0, palette.purple, 8],
  [8, 1, 2, 2.4, 9, 0, palette.cyan, 7],
  [0, -8, 3, 11, 3, 0, palette.blue, 5],
  [0, 2, -9, 14, 3, 0, palette.blue, 3],
];

/**
 * A dark photo studio with a few coloured light panels, baked once into a
 * reflection map. No image files are downloaded.
 */
export function createStudio(renderer: WebGLRenderer) {
  const room = new Scene();
  room.background = new Color("#0a0e24");
  const plane = new PlaneGeometry(1, 1);
  const materials = panels.map(([x, y, z, width, height, roll, color, brightness]) => {
    const material = new MeshBasicMaterial({
      color: new Color(color).multiplyScalar(brightness),
      side: DoubleSide,
    });
    const panel = new Mesh(plane, material);
    panel.position.set(x, y, z);
    panel.scale.set(width, height, 1);
    panel.lookAt(0, 0, 0);
    panel.rotateZ(MathUtils.degToRad(roll));
    room.add(panel);
    return material;
  });

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.015);
  generator.dispose();
  plane.dispose();
  materials.forEach((material) => material.dispose());
  return target;
}

/** The one real light. It follows the pointer and lets the orbit cast a shadow. */
export function createKeyLight(shadows: boolean) {
  const light = new DirectionalLight("#ffffff", 1.6);
  light.position.set(2, 3, 5);
  light.castShadow = shadows;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.radius = 5;
  light.shadow.normalBias = 0.02;
  Object.assign(light.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 12 });
  return light;
}
