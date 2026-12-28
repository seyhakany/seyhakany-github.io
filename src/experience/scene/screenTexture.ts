import { CanvasTexture, SRGBColorSpace, Texture } from "three";
import type { Project } from "@/content/portfolio";

const WIDTH = 1280;
const HEIGHT = 800;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

/** Shows the live site, or the project's logo in a glow of its own colours when there is no picture. */
export async function createScreenTexture(project: Project, anisotropy: number) {
  const finish = (texture: Texture) => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = anisotropy;
    texture.needsUpdate = true;
    return texture;
  };
  if (project.page) return finish(new Texture(await loadImage(project.page.src)));

  const picture = project.image;
  const image = await loadImage(picture.src);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is unavailable");
  context.imageSmoothingQuality = "high";

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const corners = [
    [0, HEIGHT],
    [WIDTH, 0],
  ];
  corners.forEach(([x, y], index) => {
    const glow = context.createRadialGradient(x, y, 0, x, y, WIDTH * 0.62);
    glow.addColorStop(0, project.colors[index]);
    glow.addColorStop(1, `${project.colors[index]}00`);
    context.globalAlpha = 0.6;
    context.fillStyle = glow;
    context.fillRect(0, 0, WIDTH, HEIGHT);
  });
  context.globalAlpha = 1;
  const { width, height } = picture;
  const scale = Math.min(820 / width, 500 / height);
  context.drawImage(
    image,
    (WIDTH - width * scale) / 2,
    (HEIGHT - height * scale) / 2,
    width * scale,
    height * scale,
  );

  return finish(new CanvasTexture(canvas));
}
