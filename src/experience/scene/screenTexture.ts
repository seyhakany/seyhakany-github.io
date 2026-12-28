import { CanvasTexture, SRGBColorSpace } from "three";
import type { Project } from "@/content/portfolio";
import { hash } from "../math";

const WIDTH = 960;
const HEIGHT = 600;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

/** Draws a project's logo above a skyline of tiles in the project's own colours. */
export async function createScreenTexture(project: Project, anisotropy: number) {
  const image = await loadImage(project.image.src);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is unavailable");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const cell = 40;
  const seed = project.id.length * 97;
  for (let column = 0; column < WIDTH / cell; column += 1) {
    const height = 1 + Math.floor(hash(seed + column) * 3);
    for (let row = 0; row < height; row += 1) {
      const pick = hash(seed + column * 31 + row * 7);
      context.globalAlpha = 0.35 + 0.65 * hash(seed + column * 13 + row);
      context.fillStyle = project.colors[pick > 0.78 ? 1 : 0];
      context.fillRect(column * cell + 1, HEIGHT - (row + 1) * cell + 1, cell - 2, cell - 2);
    }
  }
  context.globalAlpha = 1;

  const { width, height } = project.image;
  const scale = Math.min(620 / width, 380 / height);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    (WIDTH - width * scale) / 2,
    (HEIGHT - 80 - height * scale) / 2,
    width * scale,
    height * scale,
  );

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}
