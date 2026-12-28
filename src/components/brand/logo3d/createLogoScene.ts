import {
  ACESFilmicToneMapping,
  Group,
  MathUtils,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import { createFragments, createSolid, type Outline } from "./geometry";
import {
  applyFinish,
  createFragmentMaterial,
  createGradientTexture,
  createSolidMaterial,
  createUniforms,
  type Finish,
} from "./finishes";
import { createOrbit } from "./orbit";
import { createKeyLight, createStudio } from "./studio";
import { DURATION, frameAt } from "./timeline";

export interface LogoSceneOptions {
  outlines: Outline[];
  finish?: Finish;
  orbit?: boolean;
  /** Start with the finished logo instead of the build-up. */
  still?: boolean;
  /** No floating, pointer or scroll response, for reduced motion. */
  reducedMotion?: boolean;
  /** Radians of turn per viewport height scrolled. 0 turns it off. */
  scrollTurn?: number;
  /** Speed of the build-up. 1 takes 2.7 seconds. */
  speed?: number;
  onAssembled?: () => void;
  /** The graphics context was lost, so the caller should show the flat logo. */
  onLost?: () => void;
}

export interface LogoScene {
  setFinish(finish: Finish): void;
  setOrbit(visible: boolean): void;
  replay(): void;
  /** Eases the logo to a dead-front view and hides the orbit. */
  faceFront(): void;
  /** Height of the mark on screen in CSS pixels when seen from the front. */
  markHeight(): number;
  dispose(): void;
}

/**
 * Renders the animated SK logo into a canvas. Framework-free: it owns its
 * renderer, listeners and memory, and dispose() releases all of them.
 * Throws when WebGL is not available.
 */
export function createLogoScene(canvas: HTMLCanvasElement, options: LogoSceneOptions): LogoScene {
  const { outlines, reducedMotion = false, scrollTurn = 0, speed = 1, onAssembled, onLost } = options;
  const compact = window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !compact;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 40);
  const studio = createStudio(renderer);
  scene.environment = studio.texture;
  const key = createKeyLight(!compact);
  scene.add(key);

  const uniforms = createUniforms();
  const gradient = createGradientTexture();
  const solidMaterial = createSolidMaterial(uniforms);
  applyFinish(solidMaterial, options.finish ?? "brand", gradient);
  const fragmentMaterial = createFragmentMaterial(uniforms);
  const solid = new Mesh(createSolid(outlines), solidMaterial);
  solid.receiveShadow = true;
  const fragments = new Mesh(createFragments(outlines), fragmentMaterial);
  /* The pieces move in the shader, beyond the bounds three.js knows about. */
  fragments.frustumCulled = false;
  const orbit = createOrbit();

  const logo = new Group();
  logo.add(solid, fragments, orbit.group);
  scene.add(logo);

  let time = options.still || reducedMotion ? DURATION + 2 : 0;
  let announced = false;
  let orbitWanted = options.orbit ?? true;
  let orbitShown = orbitWanted ? 1 : 0;
  let front = 0;
  let frontWanted = 0;
  let distance = 8;
  let frame = 0;
  let previous = 0;
  let onScreen = true;
  let disposed = false;
  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0, turn: 0 };

  let pixelRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.75 : 2);
  let slowFrames = 0;

  function draw(delta: number) {
    const now = frameAt(time);
    const damping = 1 - Math.exp(-delta * 5);
    front += (frontWanted - front) * (1 - Math.exp(-delta * 11));
    const life = reducedMotion ? 0 : now.life * (1 - front);
    eased.x += (pointer.x - eased.x) * damping;
    eased.y += (pointer.y - eased.y) * damping;
    const turn = scrollTurn && !reducedMotion ? (window.scrollY / window.innerHeight) * scrollTurn : 0;
    eased.turn += (turn - eased.turn) * damping;
    const orbitDamping = 1 - Math.exp(-delta * (frontWanted ? 14 : 5));
    orbitShown += ((orbitWanted ? 1 : 0) - orbitShown) * (reducedMotion ? 1 : orbitDamping);

    uniforms.uAssemble.value = now.assemble;
    uniforms.uSweep.value = now.sweep;
    fragments.visible = now.sweep < 2.8;
    solid.visible = now.sweep > -2.6;
    solid.castShadow = !fragments.visible;
    orbit.update(now.orbit * orbitShown, 0.45 + (reducedMotion ? 0 : time * 0.55));

    logo.position.y = Math.sin(time * 1.1) * 0.05 * life;
    logo.rotation.set(
      0.06 * (1 - front) + (eased.y * 0.22 + Math.sin(time * 0.7) * 0.03) * life,
      -0.2 * (1 - front) + (eased.x * 0.4 + Math.sin(time * 0.5) * 0.07) * life + eased.turn * (1 - front),
      0,
    );

    camera.position.set(
      MathUtils.lerp(0, -3.2, now.camera) + eased.x * 0.25 * life,
      MathUtils.lerp(0, -1.4, now.camera) - eased.y * 0.15 * life,
      distance * MathUtils.lerp(1, 0.82, now.camera),
    );
    camera.lookAt(0, 0, 0);
    key.position.set(2 + eased.x * 4, 3 - eased.y * 3, 5);
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    /* Keep the orbit (5.2 wide, 3.6 tall) inside the frame at any shape. */
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    distance = Math.max(3.6 / 2 / half, 5.2 / 2 / half / camera.aspect) + 1.5;
    camera.updateProjectionMatrix();
    draw(0);
  }

  function loop(stamp: number) {
    frame = requestAnimationFrame(loop);
    const elapsed = previous ? stamp - previous : 0;
    previous = stamp;
    /* A long pause must not make the animation jump. */
    const delta = Math.min(elapsed / 1000, 0.05);
    time += time < DURATION ? delta * speed : delta;
    slowFrames = elapsed > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 30 && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.5);
      slowFrames = 0;
      resize();
    }
    draw(delta);
    if (!announced && time >= DURATION) {
      announced = true;
      onAssembled?.();
    }
  }

  function start() {
    if (disposed || frame || reducedMotion || !onScreen || document.hidden) return;
    previous = 0;
    frame = requestAnimationFrame(loop);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  if (!reducedMotion) {
    window.addEventListener(
      "pointermove",
      (event) => {
        pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
      },
      { signal, passive: true },
    );
  }
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()), { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      stop();
      if (!disposed) onLost?.();
    },
    { signal },
  );

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) start();
    else stop();
  });
  visibility.observe(canvas);

  resize();
  start();
  if (reducedMotion) onAssembled?.();

  return {
    setFinish(finish) {
      applyFinish(solidMaterial, finish, gradient);
      if (!frame) draw(0);
    },
    setOrbit(visible) {
      orbitWanted = visible;
      if (!frame) draw(1);
    },
    replay() {
      if (reducedMotion) return;
      time = 0;
      announced = false;
      frontWanted = 0;
      start();
    },
    faceFront() {
      frontWanted = 1;
      orbitWanted = false;
    },
    markHeight() {
      const toFace = distance - 0.19;
      return canvas.clientHeight / (toFace * Math.tan(MathUtils.degToRad(camera.fov / 2)));
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      listeners.abort();
      sizes.disconnect();
      visibility.disconnect();
      solid.geometry.dispose();
      fragments.geometry.dispose();
      solidMaterial.dispose();
      fragmentMaterial.dispose();
      gradient.dispose();
      orbit.dispose();
      key.dispose();
      studio.dispose();
      renderer.dispose();
      /* Browsers allow few contexts, and the hero needs one right after this. */
      renderer.forceContextLoss();
    },
  };
}
