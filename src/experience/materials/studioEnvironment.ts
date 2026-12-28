import {
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  type WebGLRenderer,
} from "three";

/** Light panels: position, size and brightness. Reflections come from these, not an image file. */
const panels = [
  { at: [0, 9, 0], size: [9, 0.2, 9], color: "#ffffff", power: 7 },
  { at: [-10, 2, 3], size: [0.2, 7, 5], color: "#7d8dff", power: 7 },
  { at: [10, 1, 4], size: [0.2, 9, 2], color: "#a9edff", power: 4.5 },
  { at: [0, 1, 11], size: [12, 1.2, 0.2], color: "#ffffff", power: 4 },
] as const;

export function createStudioEnvironment(renderer: WebGLRenderer) {
  const scene = new Scene();
  scene.background = new Color("#2a3050");
  const box = new BoxGeometry();
  const materials = panels.map(({ at, size, color, power }) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
    const panel = new Mesh(box, material);
    panel.position.set(at[0], at[1], at[2]);
    panel.scale.set(size[0], size[1], size[2]);
    scene.add(panel);
    return material;
  });
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(scene, 0.03);
  generator.dispose();
  box.dispose();
  for (const material of materials) material.dispose();
  return { texture: target.texture, dispose: () => target.dispose() };
}
