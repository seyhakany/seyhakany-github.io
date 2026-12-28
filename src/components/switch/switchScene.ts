import {
  ACESFilmicToneMapping,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import outlines from "@/components/brand/geometry.json";
import { applyFinish, createGradientTexture, palette } from "@/components/brand/logo3d/finishes";
import { createSolid } from "@/components/brand/logo3d/geometry";
import { createKeyLight, createStudio } from "@/components/brand/logo3d/studio";
import { hash } from "@/experience/math";

/** Seconds for the wall to close and to open again. */
const CLOSE = 1.35;
const OPEN = 1.5;

/** The visible height at the wall, in world units. */
const VIEW_HEIGHT = 10;
const LENGTH = 5.4;
const WIDTH = 1.3;
/** The angle of the diagonals in the SK mark. */
const ANGLE = -Math.PI / 4;

const metals = ["#1a2158", "#262f7a", "#141a47", "#39459c", palette.purple, palette.blue, palette.cyan, palette.silver];

type Blade = {
  home: Vector3;
  /** Along the diagonal, alternating by row, so neighbours slide past each other. */
  slide: Vector3;
  tilt: number;
  closeDelay: number;
  openDelay: number;
  out: Vector3;
  spin: Vector3;
};

/** Long bevelled blades, laid like bricks along the diagonal, that together cover the view. */
function createBlades(width: number, height: number) {
  const along = new Vector3(Math.cos(ANGLE), Math.sin(ANGLE), 0);
  const across = new Vector3(-along.y, along.x, 0);
  const reach = Math.hypot(width, height) / 2 + WIDTH;
  const rows = Math.ceil(reach / WIDTH);
  const columns = Math.ceil(reach / LENGTH) + 1;
  const far = Math.hypot(width, height) / 2;
  const blades: Blade[] = [];

  for (let row = -rows; row <= rows; row += 1) {
    const shift = hash(row * 17 + 401) * LENGTH;
    for (let column = -columns; column <= columns; column += 1) {
      const seed = (row + 60) * 71 + column + 30;
      const home = along
        .clone()
        .multiplyScalar(column * LENGTH + shift)
        .addScaledVector(across, row * WIDTH);
      const margin = LENGTH * 0.36 + WIDTH;
      if (Math.abs(home.x) > width / 2 + margin || Math.abs(home.y) > height / 2 + margin) continue;
      home.z = (hash(seed) - 0.5) * 0.7;
      const side = row % 2 === 0 ? 1 : -1;
      const away = Math.hypot(home.x, home.y) / far;
      const direction = new Vector3(home.x, home.y, 0).normalize();
      blades.push({
        home,
        slide: along.clone().multiplyScalar(side * (11 + hash(seed + 5) * 6)),
        tilt: (hash(seed + 9) - 0.5) * 0.24,
        closeDelay: (1 - away) * 0.3 + hash(seed + 13) * 0.2,
        openDelay: away * 0.34 + hash(seed + 21) * 0.1,
        out: direction.multiplyScalar(5 + hash(seed + 27) * 6).setZ(15 + hash(seed + 31) * 7),
        spin: new Vector3(hash(seed + 37) - 0.5, hash(seed + 41) - 0.5, hash(seed + 43) - 0.5).multiplyScalar(5),
      });
    }
  }
  return blades;
}

const easeOut = (t: number) => 1 - (1 - t) ** 4;
const easeIn = (t: number) => t ** 2.6;
const part = (t: number, delay: number, length: number) => MathUtils.clamp((t - delay) / length, 0, 1);

export type SwitchScene = {
  /** Closes the wall over the page and resolves with a picture of it. */
  close(): Promise<string>;
  /** Draws the closed wall at once. */
  showClosed(): void;
  /** Breaks the wall open and flies through it. */
  open(): Promise<void>;
  dispose(): void;
};

/**
 * The switch between the two versions: polished blades slide in along the diagonals of the
 * SK mark and lock into a wall while the mark spins into place. On the other side the camera
 * flies past the mark as the wall bursts towards the visitor. Throws without WebGL.
 */
export function createSwitchScene(canvas: HTMLCanvasElement): SwitchScene {
  const compact = window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  const viewWidth = window.innerWidth;
  const viewHeight = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 1.75));
  renderer.setSize(viewWidth, viewHeight, false);
  renderer.toneMapping = ACESFilmicToneMapping;

  const aspect = viewWidth / viewHeight;
  const camera = new PerspectiveCamera(38, aspect, 0.1, 60);
  const distance = VIEW_HEIGHT / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2));
  const scene = new Scene();
  const studio = createStudio(renderer);
  scene.environment = studio.texture;
  const key = createKeyLight(!compact);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 40 });
  key.position.set(5, 8, 16);
  scene.add(key);
  renderer.shadowMap.enabled = !compact;

  const width = VIEW_HEIGHT * aspect;
  const blades = createBlades(width, VIEW_HEIGHT);
  const bladeGeometry = new RoundedBoxGeometry(LENGTH * 0.985, WIDTH * 0.965, 0.62, 3, 0.1);
  const bladeMaterial = new MeshPhysicalMaterial({
    metalness: 1,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    iridescence: 0.75,
    iridescenceIOR: 1.5,
    envMapIntensity: 1.5,
  });
  const wall = new InstancedMesh(bladeGeometry, bladeMaterial, blades.length);
  wall.castShadow = true;
  wall.receiveShadow = true;
  wall.frustumCulled = false;
  const tints = new Float32Array(blades.length * 3);
  const tint = new Color();
  blades.forEach((_, index) => {
    const pick = hash(index * 53 + 7);
    // Mostly deep metal, with a few blades in each brand colour.
    const metal = pick < 0.72 ? metals[Math.floor(pick * 5.5)] : metals[4 + Math.floor((pick - 0.72) * 14.2)];
    tint.set(metal).toArray(tints, index * 3);
  });
  wall.instanceColor = new InstancedBufferAttribute(tints, 3);
  scene.add(wall);

  // Hides the page behind the seams once the blades have met.
  const backMaterial = new MeshBasicMaterial({ color: palette.midnight, transparent: true, toneMapped: false });
  const back = new Mesh(new PlaneGeometry(width * 1.6, VIEW_HEIGHT * 1.6), backMaterial);
  back.position.z = -1.2;
  scene.add(back);

  const gradient = createGradientTexture();
  const markMaterial = new MeshPhysicalMaterial();
  applyFinish(markMaterial, "brand", gradient);
  const markGeometry = createSolid([outlines.s, outlines.k]);
  const mark = new Group();
  const letters = new Mesh(markGeometry, markMaterial);
  letters.castShadow = true;
  mark.add(letters);
  scene.add(mark);
  const markScale = Math.min(2.3, (width * 0.66) / 2.95);

  const matrix = new Matrix4();
  const position = new Vector3();
  const size = new Vector3();
  const base = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), ANGLE);
  const turn = new Quaternion();
  const axis = new Vector3();
  const longAxis = new Vector3(1, 0, 0);

  function place(index: number, scale: number) {
    matrix.compose(position, turn, size.setScalar(scale));
    wall.setMatrixAt(index, matrix);
  }

  function drawClosing(t: number) {
    blades.forEach((blade, index) => {
      const away = 1 - easeOut(part(t, blade.closeDelay * 0.9, 0.55));
      position.copy(blade.home).addScaledVector(blade.slide, away);
      position.z += away * 7;
      turn.copy(base).multiply(axisTurn(longAxis, blade.tilt + away * 3.4));
      place(index, away >= 1 ? 0 : 1);
    });
    backMaterial.opacity = MathUtils.smoothstep(t, 0.55, 0.85);
    const arrive = easeOut(part(t, 0.3, 0.7));
    mark.visible = arrive > 0;
    mark.scale.setScalar(Math.max(markScale * arrive, 0.0001));
    mark.position.set(0, 0, MathUtils.lerp(8, 1.5, arrive));
    mark.rotation.set((1 - arrive) * 0.9, (1 - arrive) * -Math.PI * 2.2, (1 - arrive) * 0.4);
    camera.position.set((1 - easeOut(t)) * -2.2, (1 - easeOut(t)) * 1.1, distance);
    finish(1 - easeOut(t));
  }

  function drawOpening(t: number) {
    blades.forEach((blade, index) => {
      const gone = easeIn(part(t, blade.openDelay, 0.62));
      position.copy(blade.home).addScaledVector(blade.out, gone);
      const angle = blade.spin.length() * gone;
      turn.copy(base);
      if (angle > 0) turn.premultiply(axisTurn(axis.copy(blade.spin).normalize(), angle));
      turn.multiply(axisTurn(longAxis, blade.tilt));
      place(index, gone >= 1 ? 0 : 1);
    });
    backMaterial.opacity = 1 - MathUtils.smoothstep(t, 0.1, 0.32);
    // The visitor passes through the channel between the two letters.
    const pass = easeIn(part(t, 0, 0.72));
    mark.visible = pass < 1;
    mark.scale.setScalar(markScale);
    mark.position.set(pass * 0.8, 0, MathUtils.lerp(1.5, distance + 2, pass));
    mark.rotation.set(0, pass * -0.7, pass * 0.5);
    camera.position.set(0, 0, distance);
    finish(t * 0.8);
  }

  function axisTurn(vector: Vector3, angle: number) {
    return spare.setFromAxisAngle(vector, angle);
  }

  function finish(sway: number) {
    camera.lookAt(0, 0, 0);
    // Moving the studio around the metal makes the light sweep across it.
    scene.environmentRotation.set(0, sway * 1.4, sway * 0.5);
    wall.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  const spare = new Quaternion();

  let frame = 0;
  let disposed = false;
  const play = (seconds: number, draw: (t: number) => void) =>
    new Promise<void>((resolve) => {
      let time = 0;
      let previous = 0;
      const step = (stamp: number) => {
        if (disposed) return;
        // A slow frame, such as the first one, must not swallow the movement.
        time += previous ? Math.min((stamp - previous) / 1000, 0.1) : 0;
        previous = stamp;
        const t = Math.min(time / seconds, 1);
        draw(t);
        if (t < 1) frame = requestAnimationFrame(step);
        else resolve();
      };
      frame = requestAnimationFrame(step);
    });

  return {
    async close() {
      await play(CLOSE, drawClosing);
      drawClosing(1);
      // Read in the same task as the drawing, while the picture is still in the buffer.
      return canvas.toDataURL("image/jpeg", 0.82);
    },
    showClosed: () => drawClosing(1),
    open: () => play(OPEN, drawOpening),
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      bladeGeometry.dispose();
      bladeMaterial.dispose();
      wall.dispose();
      back.geometry.dispose();
      backMaterial.dispose();
      markGeometry.dispose();
      markMaterial.dispose();
      gradient.dispose();
      studio.dispose();
      key.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
