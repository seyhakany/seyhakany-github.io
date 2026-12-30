import { CARD } from "@/content/card";

const WIDTH = 2048;
const SCALE = WIDTH / CARD.width;
/** Text is set this much larger and scaled back, because some browsers refuse very small type. */
const TYPE = 10;

/** How shiny the parts of a face are. Both values run from 0 to 1. */
export type Surface = { roughness: number; metalness: number };

const newCanvas = () => {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = Math.round(CARD.height * SCALE);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas");
  return { canvas, context };
};

/** Three.js reads roughness from green and metalness from blue. */
const surfaceColor = ({ roughness, metalness }: Surface) => `rgb(0 ${roughness * 255} ${metalness * 255})`;

function matrixOf(shape: SVGGraphicsElement, root: SVGSVGElement) {
  let matrix = new DOMMatrix();
  for (let node: Element | null = shape; node && node !== root; node = node.parentElement) {
    const own = (node as SVGGraphicsElement).transform.baseVal.consolidate()?.matrix;
    if (own) matrix = new DOMMatrix([own.a, own.b, own.c, own.d, own.e, own.f]).multiply(matrix);
  }
  return matrix;
}

function fillOf(context: CanvasRenderingContext2D, fill: string, root: SVGSVGElement) {
  const id = /url\("?#([^")]+)/.exec(fill)?.[1];
  if (!id) return fill;
  const source = root.querySelector<SVGLinearGradientElement>(`[id="${id}"]`);
  if (!source) return "transparent";
  const [x1, y1, x2, y2] = [source.x1, source.y1, source.x2, source.y2].map((end) => end.baseVal.value);
  const gradient = context.createLinearGradient(x1, y1, x2, y2);
  for (const stop of source.querySelectorAll("stop")) gradient.addColorStop(stop.offset.baseVal, getComputedStyle(stop).stopColor);
  return gradient;
}

/**
 * Copies a face of the card from the page's own SVG onto two canvases: its colours, and where it is
 * shiny. The 3D card therefore always matches the printed one.
 */
export function paintFace(root: SVGSVGElement, ground: Surface, foil: Surface) {
  const colors = newCanvas();
  const surface = newCanvas();
  surface.context.fillStyle = surfaceColor(ground);
  surface.context.fillRect(0, 0, WIDTH, surface.canvas.height);

  for (const shape of root.querySelectorAll<SVGGraphicsElement>("rect, path, text")) {
    if (shape.closest("[data-light]")) continue;
    const style = getComputedStyle(shape);
    const matrix = new DOMMatrix().scale(SCALE).multiply(matrixOf(shape, root));
    const { context } = colors;
    context.setTransform(matrix);
    context.fillStyle = fillOf(context, style.fill, root);
    if (shape instanceof SVGRectElement) {
      const { x, y, width, height } = shape;
      context.fillRect(x.baseVal.value, y.baseVal.value, width.baseVal.value, height.baseVal.value);
    } else if (shape instanceof SVGTextElement) {
      context.font = `${style.fontWeight} ${parseFloat(style.fontSize) * TYPE}px ${style.fontFamily}`;
      context.scale(1 / TYPE, 1 / TYPE);
      context.fillText(shape.textContent ?? "", shape.x.baseVal[0].value * TYPE, shape.y.baseVal[0].value * TYPE);
    } else {
      const path = new Path2D(shape.getAttribute("d") ?? "");
      context.fill(path);
      if (shape.hasAttribute("data-foil")) {
        surface.context.setTransform(matrix);
        surface.context.fillStyle = surfaceColor(foil);
        surface.context.fill(path);
      }
    }
  }
  return { colors: colors.canvas, surface: surface.canvas };
}
