import {
  CanvasTexture,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
import { createStudio } from "@/components/brand/logo3d/studio";
import { CARD } from "@/content/card";
import { paintFace, type Surface } from "./paintFace";

const { width, height } = CARD;
/** Bank cards have 3.18 mm corners. */
const CORNER = 3.18;
/** Thicker than a real card, so its coloured edge shows. */
const THICKNESS = 1.3;
/** The same viewing distance as the flat card's CSS perspective, in pixels. */
const DISTANCE = 1400;

const MATTE_MIDNIGHT: Surface = { roughness: 0.5, metalness: 0 };
const FOIL: Surface = { roughness: 0.2, metalness: 1 };
/** Dull enough that no reflection hides the QR code. */
const BRUSHED_SILVER: Surface = { roughness: 0.62, metalness: 0.15 };

export interface CardScene {
  /** Turns the card, in the same degrees and directions as CSS. */
  turn(rotateX: number, rotateY: number): void;
  dispose(): void;
}

function outline() {
  const [x, y] = [width / 2, height / 2];
  const shape = new Shape();
  shape.moveTo(-x + CORNER, -y);
  shape.lineTo(x - CORNER, -y).absarc(x - CORNER, -y + CORNER, CORNER, -Math.PI / 2, 0);
  shape.lineTo(x, y - CORNER).absarc(x - CORNER, y - CORNER, CORNER, 0, Math.PI / 2);
  shape.lineTo(-x + CORNER, y).absarc(-x + CORNER, y - CORNER, CORNER, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -y + CORNER).absarc(-x + CORNER, -y + CORNER, CORNER, Math.PI, Math.PI * 1.5);
  return shape;
}

/**
 * Draws the card as a solid object with foil that reflects a small studio. It draws only when the card
 * moves. Throws when WebGL is not available.
 */
export function createCardScene(
  canvas: HTMLCanvasElement,
  faces: { front: SVGSVGElement; back: SVGSVGElement },
  onLost: () => void,
): CardScene {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 100, 4000);
  camera.position.z = DISTANCE;
  const studio = createStudio(renderer);
  scene.environment = studio.texture;
  const lamp = new DirectionalLight("#ffffff", 0.7);
  lamp.position.set(-0.5, 0.8, 2);
  scene.add(lamp);

  const card = new Group();
  scene.add(card);
  const shape = outline();
  const textures: CanvasTexture[] = [];
  const materials: MeshPhysicalMaterial[] = [];
  const geometries: BufferGeometry[] = [];
  const texture = (source: HTMLCanvasElement) => {
    const made = new CanvasTexture(source);
    made.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    // Flat shapes use their own coordinates to place a texture: millimetres from the centre of the card.
    made.repeat.set(1 / width, 1 / height);
    made.offset.set(0.5, 0.5);
    textures.push(made);
    return made;
  };
  const add = (geometry: BufferGeometry, material: MeshPhysicalMaterial) => {
    geometries.push(geometry);
    materials.push(material);
    const mesh = new Mesh(geometry, material);
    card.add(mesh);
    return mesh;
  };
  const face = (source: SVGSVGElement, ground: Surface, foil: Surface) => {
    const painted = paintFace(source, ground, foil);
    const map = texture(painted.colors);
    map.colorSpace = SRGBColorSpace;
    const surface = texture(painted.surface);
    const mesh = add(
      new ShapeGeometry(shape, 12),
      new MeshPhysicalMaterial({
        map,
        roughnessMap: surface,
        metalnessMap: surface,
        roughness: 1,
        metalness: 1,
        // Part of the colour glows by itself, so the brand colours and the QR code hold up in any light.
        emissive: "#ffffff",
        emissiveMap: map,
        emissiveIntensity: 0.62,
        // Keeps the midnight ground dark. Metal ignores this, so the foil still shines.
        specularIntensity: 0.3,
        envMapIntensity: 0.9,
      }),
    );
    mesh.position.z = THICKNESS / 2 + 0.01;
    return mesh;
  };

  face(faces.front, MATTE_MIDNIGHT, FOIL);
  const back = face(faces.back, BRUSHED_SILVER, BRUSHED_SILVER);
  back.rotation.y = Math.PI;
  back.position.z *= -1;
  const body = new ExtrudeGeometry(shape, { depth: THICKNESS, bevelEnabled: false, curveSegments: 12 });
  body.translate(0, 0, -THICKNESS / 2);
  add(body, new MeshPhysicalMaterial({ color: "#22d3ee", metalness: 0.6, roughness: 0.3 }));

  let frame = 0;
  const draw = () => {
    frame = 0;
    renderer.render(scene, camera);
  };
  const redraw = () => {
    frame ||= requestAnimationFrame(draw);
  };

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.setSize(clientWidth, clientHeight, false);
    // One unit is one pixel at the card's own depth, so it covers the flat card exactly.
    camera.aspect = clientWidth / clientHeight;
    camera.fov = MathUtils.radToDeg(2 * Math.atan(clientHeight / 2 / DISTANCE));
    camera.updateProjectionMatrix();
    card.scale.setScalar(faces.front.clientWidth / width);
    draw();
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const listeners = new AbortController();
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      onLost();
    },
    { signal: listeners.signal },
  );
  resize();

  return {
    turn(rotateX, rotateY) {
      // CSS measures down the screen and three.js up, so the first angle changes sign.
      card.rotation.set(MathUtils.degToRad(-rotateX), MathUtils.degToRad(rotateY), 0);
      redraw();
    },
    dispose() {
      cancelAnimationFrame(frame);
      listeners.abort();
      sizes.disconnect();
      for (const item of [...geometries, ...materials, ...textures]) item.dispose();
      studio.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
