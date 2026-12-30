import {
  Color,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  InstancedMesh,
  LinearSRGBColorSpace,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { flightAt, throwCube, VIEW_HEIGHT, type SplashGrid } from "@/experience/animation/splash";

/** From the button outwards: cyan, blue and purple. */
const SWEEP = ["#22c4ee", "#2f6bff", "#7038f5"].map((color) => new Color(color));

/** x, y, z, width, height and brightness of the panels that the cubes reflect. */
const PANELS = [
  [-6, 7, 5, 7, 4, 9],
  [7, 3, 6, 3, 8, 5],
  [0, -7, 5, 9, 2, 2.5],
  [0, 2, 11, 3, 3, 4],
] as const;

function createReflections(renderer: WebGLRenderer) {
  const room = new Scene();
  room.background = new Color().setHex(0x1a1f66, LinearSRGBColorSpace);
  const plane = new PlaneGeometry(1, 1);
  const materials = PANELS.map(([x, y, z, width, height, brightness]) => {
    const color = new Color(brightness, brightness, brightness * 1.1);
    const material = new MeshBasicMaterial({ color, side: DoubleSide });
    const panel = new Mesh(plane, material);
    panel.position.set(x, y, z);
    panel.scale.set(width, height, 1);
    panel.lookAt(0, 0, 0);
    room.add(panel);
    return material;
  });
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.03);
  generator.dispose();
  plane.dispose();
  for (const material of materials) material.dispose();
  return target;
}

/**
 * Glossy cubes that leap off the page towards the visitor. The page itself is not part of the
 * scene: it only catches the shadows. Made ahead of time, so the first press does not stutter.
 */
export class SplashScene {
  readonly canvas = document.createElement("canvas");
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(2 * MathUtils.radToDeg(Math.atan(0.5)), 1, 10, 3000);
  private readonly shape = new RoundedBoxGeometry(1, 1, 1, 3, 0.1);
  private readonly material: MeshStandardMaterial;
  private readonly floor = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.42 }));
  private readonly sun = new DirectionalLight("#ffffff", 3.6);
  private readonly reflections;
  private readonly place = new Object3D();
  private readonly axis = new Vector3();
  private cubes: InstancedMesh | null = null;

  constructor(shadows: boolean) {
    this.canvas.dataset.splashCanvas = "";
    this.canvas.setAttribute("aria-hidden", "true");
    this.renderer = new WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.reflections = createReflections(this.renderer);
    this.material = new MeshStandardMaterial({
      roughness: 0.24,
      metalness: 0.35,
      envMap: this.reflections.texture,
      envMapIntensity: 0.75,
    });
    this.floor.material.color.setHex(0x04062a, LinearSRGBColorSpace);
    this.floor.receiveShadow = true;
    this.sun.position.set(-520, 760, 820);
    this.sun.castShadow = shadows;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.002;
    this.sun.shadow.normalBias = 1.5;
    this.sun.shadow.radius = 3;
    this.camera.position.z = VIEW_HEIGHT;
    this.scene.add(new HemisphereLight("#ffffff", "#2a1a8a", 1.1), this.sun, this.floor);
  }

  get lost() {
    return this.renderer.getContext().isContextLost();
  }

  /** Compiles everything with a single cube, so it is ready for the first press. */
  async prepare(grid: SplashGrid) {
    this.setUp({ ...grid, cubes: grid.cubes.slice(0, 1) }, 1, 1);
    this.draw(grid, 0.5);
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => undefined);
    this.rest();
  }

  /** Places and colours the cubes for a page of this size, in pixels. */
  setUp({ cubes }: SplashGrid, width: number, height: number) {
    this.rest();
    const aspect = width / height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.floor.scale.set(VIEW_HEIGHT * aspect * 1.4, VIEW_HEIGHT * 1.4, 1);
    const side = (VIEW_HEIGHT * Math.max(aspect, 1)) / 2 + 260;
    Object.assign(this.sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side, near: 10, far: 3400 });
    this.sun.shadow.camera.updateProjectionMatrix();

    const mesh = new InstancedMesh(this.shape, this.material, cubes.length);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const color = new Color();
    cubes.forEach(({ away, luck }, i) => {
      const at = Math.min(1, away * 1.05) * 2;
      if (at < 1) color.lerpColors(SWEEP[0], SWEEP[1], at);
      else color.lerpColors(SWEEP[1], SWEEP[2], at - 1);
      mesh.setColorAt(i, color.multiplyScalar(0.82 + luck * 0.36));
    });
    this.cubes = mesh;
    this.scene.add(mesh);
  }

  /** Draws the wave when it has crossed a share `t` of the page. */
  draw({ columns, rows, width, height, cubes }: SplashGrid, t: number) {
    const mesh = this.cubes;
    if (!mesh) return;
    const { place, axis } = this;
    const unit = VIEW_HEIGHT / (rows * height);
    const [w, h] = [width * unit, height * unit];
    let flying = 0;
    for (let i = 0; i < mesh.count; i += 1) {
      const cube = cubes[i];
      const flight = flightAt(t, cube);
      if (flight <= 0 || flight >= 1) {
        place.scale.setScalar(0);
      } else {
        const pose = throwCube(flight, w, cube);
        // It also moves towards the middle, so from the front it still covers its own place.
        const nearer = 1 - pose.height / VIEW_HEIGHT;
        place.position.set(
          (cube.x - (columns * width) / 2) * unit * nearer,
          ((rows * height) / 2 - cube.y) * unit * nearer,
          pose.height,
        );
        place.quaternion.setFromAxisAngle(axis.set(cube.axis.x, cube.axis.y, 0), pose.tip);
        place.rotateZ(pose.spin);
        place.scale.set(w * pose.scale, h * pose.scale, w * pose.scale);
        flying += 1;
      }
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = flying > 0;
    this.renderer.render(this.scene, this.camera);
  }

  /** Gives back the memory of a picture as large as the screen. */
  rest() {
    this.cubes?.removeFromParent();
    this.cubes?.dispose();
    this.cubes = null;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(1, 1, false);
  }

  dispose() {
    this.rest();
    this.canvas.remove();
    this.shape.dispose();
    this.material.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
    this.reflections.dispose();
    this.sun.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
