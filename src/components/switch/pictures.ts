import { LANGUAGE_KEY } from "@/components/language/languageScript";
import { basePath } from "@/content/site";

export type VersionId = "classic" | "new";
export type PictureSize = "phone" | "tablet" | "desktop";
export type PictureKind = { version: VersionId; theme: "dark" | "light"; khmer: boolean; size: PictureSize };

/** `yarn switch-pictures` makes these files. The classic version has no Khmer. */
export const pictureName = ({ version, theme, khmer, size }: PictureKind) =>
  `${version}-${theme}${khmer && version === "new" ? "-km" : ""}-${size}.webp`;

export const sizeFor = (width: number, height: number): PictureSize =>
  width < 700 ? "phone" : width < height ? "tablet" : "desktop";

/** The pictures of both versions as this visitor sees them, the current one first. */
function pictureUrls(current: VersionId) {
  let khmer = false;
  try {
    khmer = localStorage.getItem(LANGUAGE_KEY) === "km";
  } catch {
    // Without storage the page is in English.
  }
  const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  const size = sizeFor(window.innerWidth, window.innerHeight);
  const versions: VersionId[] = current === "new" ? ["new", "classic"] : ["classic", "new"];
  return versions.map((version) => `${basePath}/switch/${pictureName({ version, theme, khmer, size })}`);
}

/** Loads both pictures, the current version first. Later calls are answered by the browser's cache. */
export const loadPictures = (current: VersionId) =>
  Promise.all(
    pictureUrls(current).map(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    }),
  );

/** Screens this close to a picture's proportions stretch it, which keeps everything in its place. */
const ALIKE = 0.15;

/** Fills a page of these proportions with a picture. A very different page crops it, from the top down. */
export function fitPicture(image: HTMLImageElement, aspect: number) {
  const canvas = document.createElement("canvas");
  canvas.height = 1100;
  canvas.width = Math.round(canvas.height * aspect);
  const across = canvas.width / image.width;
  const down = canvas.height / image.height;
  const alike = Math.abs(across / down - 1) < ALIKE;
  const scale = Math.max(across, down);
  const width = alike ? canvas.width : image.width * scale;
  const height = alike ? canvas.height : image.height * scale;
  canvas.getContext("2d")?.drawImage(image, (canvas.width - width) / 2, 0, width, height);
  return canvas;
}
