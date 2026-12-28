import { packWord, type Word } from "@/experience/formations/writing";

const SIZE = 150;

/** Draws the word with the page's own heading font and turns it into places for the tiles. */
export async function shapeWord(text: string): Promise<Word | null> {
  const style = getComputedStyle(document.documentElement);
  const families = ["--font-display", "--font-khmer"].map((name) => style.getPropertyValue(name).trim()).filter(Boolean);
  const font = `800 ${SIZE}px ${[...families, "sans-serif"].join(", ")}`;
  await document.fonts.load(font, text).catch(() => undefined);

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.font = font;
  canvas.width = Math.ceil(context.measureText(text).width) + SIZE;
  canvas.height = SIZE * 2.4;
  context.font = font;
  context.textBaseline = "alphabetic";
  context.fillText(text, SIZE / 2, SIZE * 1.5);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  return packWord((x, y) => data[(y * canvas.width + x) * 4 + 3] > 127, canvas.width, canvas.height);
}
