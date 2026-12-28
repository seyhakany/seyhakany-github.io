import { Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from "three";
import { palette } from "./finishes";

const RADIUS = 2.32;

/**
 * The orbit from the flat logo as a true circle in space. Seen from the front
 * it shows the same tilted ellipse, passing behind and in front of the mark.
 */
export function createOrbit() {
  const metal = new MeshStandardMaterial({ color: palette.silver, metalness: 1, roughness: 0.16 });
  const light = new MeshStandardMaterial({
    color: palette.cyan,
    emissive: palette.cyan,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const ring = new Mesh(new TorusGeometry(RADIUS, 0.045, 12, 160), metal);
  const node = new Mesh(new SphereGeometry(0.17, 32, 20), light);
  ring.castShadow = true;
  node.castShadow = true;

  const path = new Group();
  path.add(ring, node);
  path.rotation.x = -Math.PI / 2 + 0.44;
  const group = new Group();
  group.add(path);
  group.rotation.z = (28 * Math.PI) / 180;

  return {
    group,
    /** Widens from behind the letters while it fades in, and moves the node along. */
    update(presence: number, angle: number) {
      group.visible = presence > 0.03;
      group.scale.setScalar(0.72 + 0.28 * presence);
      metal.opacity = presence;
      metal.transparent = presence < 0.99;
            node.scale.setScalar(presence);
      node.position.set(Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS, 0);
    },
    dispose() {
      ring.geometry.dispose();
      node.geometry.dispose();
      metal.dispose();
      light.dispose();
    },
  };
}
