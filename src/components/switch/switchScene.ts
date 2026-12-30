import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  InstancedMesh,
  LinearSRGBColorSpace,
  MathUtils,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  type Texture,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import outlines from "@/components/brand/geometry.json";
import { applyFinish, createGradientTexture, createSolidMaterial, createUniforms } from "@/components/brand/logo3d/finishes";
import { createSolid } from "@/components/brand/logo3d/geometry";
import { createStudio } from "@/components/brand/logo3d/studio";
import { clamp, hash, lerp } from "@/experience/math";
import { fitPicture } from "./pictures";
import * as shaders from "./switchShaders";

/** Seconds for the whole flight. The next page takes over when the logo stands still between its blades. */
const FLIGHT = 4.2;
const HANDOVER = 0.475;

/** How far the camera is from the page. The page is one unit tall. */
const DISTANCE = 1.5;
const POINTS = 21_000;
/** The SK mark is about three units wide. */
const MARK_WIDTH = 94 / 32;
/** The angle of the diagonals in the SK mark. */
const ANGLE = -Math.PI / 4;
const BLADE = { length: 0.62, width: 0.125 };
/** Mostly deep metal, so the mark stands out, with a few blades in a brand colour. */
const METALS = ["#0d1240", "#141a47", "#1a2158", "#10163f", "#262f7a", "#1a2158", "#141a47", "#4a22b8", "#1f49c0"];

const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const soft = (x: number) => x * x * x * (x * (6 * x - 15) + 10);
const inOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);

/** Writes the colour as the screen shows it, like the other shaders of the switch. */
function writeScreenColor<T extends Material>(material: T) {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <colorspace_fragment>",
      "gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));",
    );
  };
  material.customProgramCacheKey = () => `${key}-screen`;
  return material;
}

/** Points spread evenly over the surface of the mark, the same ones every time. */
function spreadOver(geometry: BufferGeometry, count: number) {
  const source = geometry.index ? geometry.toNonIndexed() : geometry;
  const position = source.getAttribute("position");
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const read = (i: number) => {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
  };
  const sums: number[] = [];
  let total = 0;
  for (let i = 0; i < position.count; i += 3) {
    read(i);
    total += b.cross(c).length();
    sums.push(total);
  }
  const spread = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const pick = hash(i * 7 + 1) * total;
    read(Math.max(0, sums.findIndex((sum) => sum >= pick)) * 3);
    let [x, y] = [hash(i * 7 + 2), hash(i * 7 + 3)];
    if (x + y > 1) [x, y] = [1 - x, 1 - y];
    a.addScaledVector(b, x).addScaledVector(c, y).toArray(spread, i * 3);
  }
  return spread;
}

type Blade = { x: number; y: number; seed: number; side: number; away: number };

/** Blades laid like bricks along the diagonal, with gaps that let the tunnel through. */
function layBlades(aspect: number) {
  const blades: Blade[] = [];
  // What the camera sees where the blades are, and a little more.
  const halfWidth = 0.833 * aspect + 0.25;
  const halfHeight = 1.05;
  const reach = Math.hypot(halfWidth, halfHeight);
  const rows = Math.ceil(reach / BLADE.width);
  const columns = Math.ceil(reach / BLADE.length) + 1;
  for (let row = -rows; row <= rows; row += 1) {
    for (let column = -columns; column <= columns; column += 1) {
      const seed = (row + 60) * 71 + column + 30;
      if (hash(seed) > 0.8) continue;
      const along = (column + hash(row * 17 + 401)) * BLADE.length;
      const across = row * BLADE.width;
      const x = (along + across) * Math.SQRT1_2;
      const y = (across - along) * Math.SQRT1_2;
      if (Math.abs(x) > halfWidth || Math.abs(y) > halfHeight) continue;
      blades.push({ x, y, seed, side: row % 2 ? 1 : -1, away: Math.hypot(x, y) / reach });
    }
  }
  return blades;
}

export type SwitchScene = {
  /** Flies from this version to the SK mark and resolves with a picture of it. */
  close(): Promise<string>;
  /** Draws the mark between its blades at once. */
  showClosed(): void;
  /** Flies past the mark into the other version. */
  open(): Promise<void>;
  dispose(): void;
};

/**
 * The switch between the two versions, one flight through a tunnel of light. A laser turns the page
 * into a hologram, whose points build the SK mark while metal blades lock in around it. The mark
 * flies past the visitor, a block with both versions on its sides turns, and a drop of glass opens
 * the other version. Rejects without WebGL.
 */
export async function createSwitchScene(canvas: HTMLCanvasElement, pictures: HTMLImageElement[]): Promise<SwitchScene> {
  const renderer = new WebGLRenderer({ canvas, powerPreference: "high-performance" });
  // The shaders write screen colours themselves.
  renderer.outputColorSpace = LinearSRGBColorSpace;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;
  // Every pixel passes through the glass, so very large screens get a slightly softer picture.
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_800_000 / (width * height)));
  renderer.setPixelRatio(ratio);
  renderer.setSize(width, height, false);
  renderer.autoClear = false;

  const trash: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(item: T) => {
    trash.push(item);
    return item;
  };
  const dispose = () => {
    for (const item of trash.reverse()) item.dispose();
    renderer.forceContextLoss();
  };

  try {
    return await build();
  } catch (error) {
    dispose();
    throw error;
  }

  async function build(): Promise<SwitchScene> {
    const [here, there] = pictures.map((picture) => keep(new CanvasTexture(fitPicture(picture, aspect))));
    for (const texture of [here, there]) texture.generateMipmaps = false;
    const light = document.documentElement.dataset.theme === "light";

    const value = <T>(initial: T) => ({ value: initial });
    const uniforms = {
      uPage: value<Texture>(here),
      uAspect: value(aspect),
      uLight: value(light ? 1 : 0),
      /** Where the laser is, how high the hologram stands, and how much of it has dissolved. */
      uUp: value(0),
      uLift: value(0),
      uGone: value(0),
      uPower: value(0),
      /** The way through the tunnel, and its speed. */
      uGo: value(0),
      uRush: value(0),
      /** The points on their way to the mark, and on to the block. */
      uTime: value(0),
      uBall: value(0),
      uBox: value(0),
      uFade: value(1),
      uDone: value(0),
      uRing: value(1),
      uPixel: value((height * ratio) / 996),
      uSolid: value(0),
      uO: value(0),
      /** The drop has to grow past the corners. */
      uReach: value(Math.hypot(1, aspect) / 2 + 0.27),
    };

    const scene = new Scene();
    const camera = new PerspectiveCamera(2 * MathUtils.radToDeg(Math.atan(0.5 / DISTANCE)), aspect, 0.02, 30);
    camera.position.z = DISTANCE;
    const material = (fragmentShader: string, options: ConstructorParameters<typeof ShaderMaterial>[0] = {}) =>
      keep(new ShaderMaterial({ uniforms, vertexShader: shaders.surfaceVertex, fragmentShader, side: DoubleSide, ...options }));
    const glowing = { transparent: true, blending: AdditiveBlending, depthWrite: false };
    const behind = { vertexShader: shaders.screenVertex, depthTest: false, depthWrite: false };
    const screen = keep(new PlaneGeometry(2, 2));
    const sheet = keep(new PlaneGeometry(aspect, 1));

    const tunnel = new Mesh(screen, material(shaders.tunnelFragment, behind));
    tunnel.frustumCulled = false;
    tunnel.renderOrder = -1;
    scene.add(tunnel);

    // The block shows the two versions in turn on its four sides.
    const block = new Group();
    for (let side = 0; side < 4; side += 1) {
      const turned = new Group();
      const own = { ...uniforms, uPage: value<Texture>(side % 2 ? there : here) };
      const face = new Mesh(sheet, material(shaders.faceFragment, { uniforms: own }));
      face.position.z = aspect / 2;
      turned.rotation.y = (side * Math.PI) / 2;
      turned.add(face);
      block.add(turned);
    }
    const lid = keep(new PlaneGeometry(aspect, aspect));
    const lidMaterial = material(shaders.capFragment);
    for (const y of [-0.5, 0.5]) {
      const cap = new Mesh(lid, lidMaterial);
      cap.rotation.x = Math.PI / 2;
      cap.position.y = y;
      block.add(cap);
    }
    scene.add(block);

    const hologram = new Group();
    const plate = new Mesh(sheet, material(shaders.plateFragment, { transparent: true, depthWrite: false }));
    plate.position.z = -0.004;
    const relief = keep(new PlaneGeometry(aspect, 1, Math.min(240, Math.round(170 * aspect)), 170));
    const lines = new Mesh(relief, material(shaders.hologramFragment, { ...glowing, vertexShader: shaders.hologramVertex }));
    lines.frustumCulled = false;
    const beam = keep(new PlaneGeometry(aspect * 1.12, 0.42));
    const laser = new Mesh(beam, material(shaders.laserFragment, glowing));
    laser.rotation.x = Math.PI / 2;
    laser.position.z = 0.21;
    hologram.add(new Mesh(sheet, material(shaders.pageFragment)), plate, lines, laser);
    scene.add(hologram);

    // The mark, in the brand's metal.
    const studio = keep(createStudio(renderer));
    const sun = new DirectionalLight("#ffffff", 4);
    sun.position.set(-2, 4, 5);
    scene.add(sun);
    const polish = createUniforms();
    const markMaterial = keep(createSolidMaterial(polish));
    applyFinish(markMaterial, "brand", keep(createGradientTexture()));
    markMaterial.envMap = studio.texture;
    writeScreenColor(markMaterial);
    const markGeometry = keep(createSolid([outlines.s, outlines.k]));
    const mark = new Mesh(markGeometry, markMaterial);
    scene.add(mark);
    const markScale = Math.min(0.3, (aspect * 1.02) / MARK_WIDTH);
    uniforms.uRing.value = markScale / 0.2;

    const blades = layBlades(aspect);
    const bladeGeometry = keep(new RoundedBoxGeometry(BLADE.length * 0.985, BLADE.width * 0.965, 0.06, 2, 0.012));
    const bladeMaterial = writeScreenColor(
      keep(
        new MeshPhysicalMaterial({
          metalness: 1,
          roughness: 0.2,
          clearcoat: 0.35,
          clearcoatRoughness: 0.08,
          envMap: studio.texture,
          envMapIntensity: 1.5,
        }),
      ),
    );
    const wall = keep(new InstancedMesh(bladeGeometry, bladeMaterial, blades.length));
    wall.frustumCulled = false;
    const metal = new Color();
    blades.forEach(({ seed }, i) => wall.setColorAt(i, metal.set(METALS[Math.floor(hash(seed + 77) * METALS.length)])));
    scene.add(wall);

    // One point for each small piece of the page.
    const rows = Math.round(Math.sqrt(POINTS / aspect));
    const columns = Math.round(rows * aspect);
    const count = rows * columns;
    const cloud = keep(new BufferGeometry());
    const places = Float32Array.from({ length: count * 2 }, (_, i) =>
      i % 2 ? (Math.floor((i >> 1) / columns) + 0.5) / rows : (((i >> 1) % columns) + 0.5) / columns,
    );
    cloud.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    cloud.setAttribute("uv", new BufferAttribute(places, 2));
    cloud.setAttribute("aMark", new BufferAttribute(spreadOver(markGeometry, count), 3));
    const own = { ...uniforms, uPose: value(hologram.matrixWorld), uCube: value(block.matrixWorld), uMark: value(mark.matrixWorld) };
    const points = new Points(
      cloud,
      material(shaders.pointsFragment, { uniforms: own, vertexShader: shaders.pointsVertex }),
    );
    points.frustumCulled = false;
    scene.add(points);

    // The glass takes the finished picture as the page behind it.
    const picture = keep(new WebGLRenderTarget(Math.round(width * ratio), Math.round(height * ratio), { samples: 4 }));
    const glassUniforms = { ...uniforms, uA: value<Texture>(picture.texture), uB: value<Texture>(there) };
    const glass = new Scene();
    const pane = new Mesh(screen, material(shaders.glassFragment, { ...behind, uniforms: glassUniforms }));
    pane.frustumCulled = false;
    glass.add(pane);

    const spare = new Object3D();
    /** Slides the blades in from both sides, then throws them past the visitor. */
    function moveBlades(closing: number, opening: number) {
      wall.visible = closing > 0 && opening < 1;
      if (!wall.visible) return;
      blades.forEach(({ x, y, seed, side, away }, i) => {
        const left = (1 - clamp((closing - hash(seed + 5) * 0.35) / 0.65)) ** 4;
        const gone = clamp((opening - away * 0.25 - hash(seed + 21) * 0.1) / 0.62) ** 2;
        const slide = side * left * (1.2 + aspect * 1.7) * Math.SQRT1_2;
        const out = Math.atan2(y, x);
        spare.position.set(
          x + slide + Math.cos(out) * gone * 0.7,
          y - slide + Math.sin(out) * gone * 0.9,
          -1 + (hash(seed + 3) - 0.5) * 0.1 + left * 0.5 + gone * 2.7,
        );
        spare.rotation.set((hash(seed + 37) - 0.5) * 6 * gone, (hash(seed + 41) - 0.5) * 6 * gone, ANGLE);
        spare.rotateX((hash(seed + 9) - 0.5) * 0.4 + left * 3.4);
        spare.scale.setScalar(left >= 1 || gone >= 1 ? 0 : 1);
        spare.updateMatrix();
        wall.setMatrixAt(i, spare.matrix);
      });
      wall.instanceMatrix.needsUpdate = true;
    }

    /** Turns the mark while the metal closes over it, then flies it past the visitor. */
    function moveMark(turn: number, polished: number, pass: number) {
      const passed = pass ** 2.4;
      mark.visible = polished > 0 && pass < 1;
      mark.scale.setScalar(markScale);
      mark.position.set(passed * 0.12, 0.03 * (1 - passed), lerp(-0.45, 1.6, passed));
      mark.rotation.set(0.12 * (1 - passed), turn - passed * 0.7, passed * 0.5);
      polish.uSweep.value = polished >= 1 ? 9 : lerp(-2.6, 2.7, polished);
      uniforms.uDone.value = clamp(polished * 1.5 - 0.5);
    }

    function render() {
      scene.updateMatrixWorld();
      renderer.setRenderTarget(picture);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(glass, camera);
    }

    /** Draws the flight at a moment from 0 to 1. */
    function draw(t: number) {
      const lifted = soft(part(t, 0.02, 0.2));
      const scanned = soft(part(t, 0, 0.145));
      hologram.visible = t < 0.29;
      hologram.position.set(0, 0.03 * lifted, -0.62 * lifted);
      hologram.rotation.set(-0.9 * lifted, 0, (0.4 - t * 0.5) * lifted);
      laser.position.y = scanned - 0.5;
      uniforms.uUp.value = scanned * 1.02;
      uniforms.uLift.value = Math.min(1, 0.35 + lifted);
      uniforms.uGone.value = part(t, 0.17, 0.25) * 1.03 - 0.01;
      uniforms.uPower.value = part(t, 0, 0.02) * (1 - part(t, 0.13, 0.155));

      moveMark(-2.3 * (1 - part(t, 0.17, 0.46)) ** 2 + 0.12 * Math.sin(t * 20), part(t, 0.35, 0.43), part(t, 0.49, 0.66));
      moveBlades(part(t, 0.29, 0.46), part(t, 0.5, 0.7));

      points.visible = t > 0.17 && t < 0.69;
      uniforms.uTime.value = t;
      uniforms.uBall.value = part(t, 0.17, 0.35);
      uniforms.uBox.value = part(t, 0.5, 0.63);
      uniforms.uFade.value = 1 - part(t, 0.63, 0.69);

      block.visible = t > 0.57;
      uniforms.uSolid.value = part(t, 0.58, 0.67);
      block.position.set(0, 0.04, -aspect / 2 - 1.15);
      // It comes to rest with the other version in front.
      block.rotation.set(0.2, -Math.PI / 2 - Math.PI * 1.35 * (1 - part(t, 0.5, 0.88)) ** 2.2, -0.06);

      uniforms.uGo.value = 38 * inOut(part(t, 0, 0.95));
      uniforms.uRush.value = Math.sin(Math.PI * part(t, 0.1, 0.9));
      uniforms.uO.value = part(t, 0.71, 1.03);
      // The pictures are only of the top of each version, so they fade out of and into the real page.
      canvas.style.opacity = String(Math.min(part(t, -0.002, 0.03), 1 - part(t, 0.93, 1)));
      render();
    }

    // Compiled together and ahead of time, so nothing stutters on the way.
    await Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(glass, camera)]);

    let frame = 0;
    let disposed = false;
    const play = (from: number, to: number) =>
      new Promise<void>((resolve) => {
        let time = 0;
        let previous = 0;
        const step = (stamp: number) => {
          if (disposed) return;
          // A slow frame, such as the first one, must not swallow the movement.
          time += previous ? Math.min((stamp - previous) / 1000, 0.1) : 0;
          previous = stamp;
          const t = Math.min(from + time / FLIGHT, to);
          draw(t);
          if (t < to) frame = requestAnimationFrame(step);
          else resolve();
        };
        frame = requestAnimationFrame(step);
      });

    return {
      async close() {
        await play(0, HANDOVER);
        draw(HANDOVER);
        // Read in the same task as the drawing, while the picture is still in the buffer.
        return canvas.toDataURL("image/jpeg", 0.82);
      },
      showClosed: () => draw(HANDOVER),
      open: () => play(HANDOVER, 1),
      dispose() {
        disposed = true;
        cancelAnimationFrame(frame);
        dispose();
      },
    };
  }
}
