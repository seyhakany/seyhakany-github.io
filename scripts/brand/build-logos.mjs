/** Writes the logo family to public/brand. Run: node scripts/brand/build-logos.mjs */
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { color, geometry, markPath, orbitBox, orbitPath } from "./lib.mjs";

const root = new URL("../../public/brand/", import.meta.url);
for (const dir of ["logo", "icons", "png", "images", "3d"]) {
  mkdirSync(new URL(`${dir}/`, root), { recursive: true });
}

const { width: W, height: H, wordmark } = geometry;
const NAME = "Seyhakany Chheng";

/** Brand gradient, always at 45 degrees like the letterforms. */
const gradient = (dx = 0, dy = 0) =>
  `<defs><linearGradient id="g" x1="${8 + dx}" y1="${-7 + dy}" x2="${86 + dx}" y2="${71 + dy}" gradientUnits="userSpaceOnUse">` +
  `<stop stop-color="${color.purple}"/><stop offset=".55" stop-color="${color.blue}"/><stop offset="1" stop-color="${color.cyan}"/>` +
  `</linearGradient></defs>`;

const svg = (box, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;

const mark = (fill, dx = 0, dy = 0) => `<path fill="${fill}" d="${markPath(dx, dy)}"/>`;
const orbit = (fill, nodeFill = fill) => {
  const { ring, node } = orbitPath();
  return `<path fill="${fill}" d="${ring}"/><circle fill="${nodeFill}" cx="${node.cx}" cy="${node.cy}" r="${node.r}"/>`;
};
const word = (fill, x, baseline) =>
  `<path fill="${fill}" transform="translate(${x} ${baseline})" d="${wordmark.d}"/>`;

const flat = `0 0 ${W} ${H}`;
const orbital = `${orbitBox.x} ${orbitBox.y} ${orbitBox.width} ${orbitBox.height}`;

/* Horizontal: the capitals are centred on the mark, one stroke-pair (28) apart. */
const horizontalWidth = Math.ceil(W + 28 + wordmark.width);
const horizontal = (markFill, wordFill, defs = "") =>
  svg(`0 0 ${horizontalWidth} ${H}`, NAME, defs + mark(markFill) + word(wordFill, W + 28, 32 + wordmark.capHeight / 2));

/* Stacked: the mark is drawn at twice its size above the name. */
const stackedWidth = Math.ceil(wordmark.width);
const stackedX = (stackedWidth - W * 2) / 2;
const stackedHeight = Math.ceil(H * 2 + 32 + wordmark.capHeight + wordmark.descent);
const stacked = (markFill, wordFill, defs = "") =>
  svg(
    `0 0 ${stackedWidth} ${stackedHeight}`,
    NAME,
    `${defs}<g transform="translate(${stackedX} 0) scale(2)">${mark(markFill)}</g>` +
      word(wordFill, 0, H * 2 + 32 + wordmark.capHeight),
  );

/* Icon tiles are 512 square with the mark optically centred. */
const tile = (scale, { radius = 0, withOrbit = false } = {}) => {
  const x = 256 - (W * scale) / 2;
  const y = 256 - (H * scale) / 2;
  const ground = `<rect width="512" height="512"${radius ? ` rx="${radius}"` : ""} fill="${color.midnight}"/>`;
  return `${gradient()}${ground}<g transform="translate(${x} ${y}) scale(${scale})">${withOrbit ? orbit(color.silver, color.cyan) : ""}${mark(withOrbit ? color.white : "url(#g)")}</g>`;
};

/* At 16px the gradient mark loses contrast, so the favicon swaps figure and
   ground: a white mark on purple to blue (about 4.5:1 or better throughout). */
const favicon =
  `<defs><linearGradient id="g" x2="512" y2="512" gradientUnits="userSpaceOnUse"><stop stop-color="${color.purple}"/><stop offset="1" stop-color="${color.blue}"/></linearGradient></defs>` +
  `<rect width="512" height="512" rx="104" fill="url(#g)"/><g transform="translate(${256 - W * 2.2} ${256 - H * 2.2}) scale(4.4)">${mark(color.white)}</g>`;

const files = {
  "logo/sk-primary.svg": svg(flat, "SK", gradient() + mark("url(#g)")),
  "logo/sk-orbit.svg": svg(orbital, "SK", gradient() + orbit(color.silver, color.cyan) + mark("url(#g)")),
  "logo/sk-orbit-black.svg": svg(orbital, "SK", orbit(color.black) + mark(color.black)),
  "logo/sk-orbit-white.svg": svg(orbital, "SK", orbit(color.white) + mark(color.white)),
  "logo/sk-horizontal.svg": horizontal("url(#g)", color.white, gradient()),
  "logo/sk-horizontal-on-light.svg": horizontal("url(#g)", color.midnight, gradient()),
  "logo/sk-horizontal-black.svg": horizontal(color.black, color.black),
  "logo/sk-horizontal-white.svg": horizontal(color.white, color.white),
  "logo/sk-stacked.svg": stacked("url(#g)", color.white, gradient()),
  "logo/sk-stacked-on-light.svg": stacked("url(#g)", color.midnight, gradient()),
  "logo/sk-monochrome.svg": svg(flat, "SK", mark("currentColor")),
  "logo/sk-silver.svg": svg(flat, "SK", mark(color.silver)),
  "logo/sk-white.svg": svg(flat, "SK", mark(color.white)),
  "logo/sk-black.svg": svg(flat, "SK", mark(color.black)),
  "icons/favicon.svg": svg("0 0 512 512", "SK", favicon),
  "icons/app-icon.svg": svg("0 0 512 512", "SK", tile(3.5, { radius: 114 })),
  "icons/social-avatar.svg": svg("0 0 512 512", "SK", tile(2.85, { withOrbit: true })),
};

for (const [name, source] of Object.entries(files)) writeFileSync(new URL(name, root), source);

const raster = (name, width, height) =>
  sharp(Buffer.from(files[name]), { density: 72 * Math.max(1, width / 128) }).resize(width, height, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });
const png = (name, out, width, height) =>
  raster(name, width, height).png({ compressionLevel: 9 }).toFile(new URL(out, root).pathname);

await Promise.all([
  png("logo/sk-primary.svg", "png/sk-primary.png", 1504),
  png("logo/sk-orbit.svg", "png/sk-orbit.png", 1600),
  png("logo/sk-horizontal.svg", "png/sk-horizontal.png", 2000),
  png("logo/sk-horizontal-on-light.svg", "png/sk-horizontal-on-light.png", 2000),
  png("logo/sk-stacked.svg", "png/sk-stacked.png", 1600),
  png("logo/sk-stacked-on-light.svg", "png/sk-stacked-on-light.png", 1600),
  png("logo/sk-white.svg", "png/sk-white.png", 1504),
  png("logo/sk-black.svg", "png/sk-black.png", 1504),
  png("logo/sk-silver.svg", "png/sk-silver.png", 1504),
  png("icons/app-icon.svg", "icons/icon-512.png", 512, 512),
  png("icons/app-icon.svg", "icons/icon-192.png", 192, 192),
  png("icons/social-avatar.svg", "icons/social-avatar.png", 1024, 1024),
]);

/* iOS masks its own corners and shows transparency as black, so this tile is square. */
await sharp(Buffer.from(svg("0 0 512 512", "SK", tile(3.5))), { density: 72 })
  .resize(180, 180)
  .flatten({ background: color.midnight })
  .png({ compressionLevel: 9 })
  .toFile(new URL("icons/apple-touch-icon.png", root).pathname);

/* favicon.ico: PNG images in an ICO container for browsers without SVG icons. */
const sizes = [16, 32, 48];
const images = await Promise.all(
  sizes.map((s) => sharp(Buffer.from(files["icons/favicon.svg"]), { density: 72 }).resize(s, s).png().toBuffer()),
);
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
images.forEach((image, i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(sizes[i], at);
  header.writeUInt8(sizes[i], at + 1);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(image.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += image.length;
});
const ico = Buffer.concat([header, ...images]);
writeFileSync(new URL("icons/favicon.ico", root), ico);

/* Next.js links these from every page and adds the right base path. */
const app = new URL("../../src/app/", import.meta.url);
writeFileSync(new URL("favicon.ico", app), ico);
writeFileSync(new URL("icon.svg", app), files["icons/favicon.svg"]);
copyFileSync(new URL("icons/apple-touch-icon.png", root), new URL("apple-icon.png", app));

console.log(`${Object.keys(files).length} SVG files and their raster exports written to public/brand`);
