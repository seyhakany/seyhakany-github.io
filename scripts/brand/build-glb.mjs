/**
 * Writes public/brand/3d/sk-logo.glb from the same geometry as the website
 * scene. Plain glTF 2.0 without compression extensions, so every viewer can
 * open it. Needs Node 22.18 or newer. Run: node scripts/brand/build-glb.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { Color, SphereGeometry, TorusGeometry } from "three";
import { createSolid } from "../../src/components/brand/logo3d/geometry.ts";
import { color, geometry } from "./lib.mjs";

const chunks = [];
const bufferViews = [];
const accessors = [];
let length = 0;

function view(bytes, target) {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const padded = Buffer.concat([buffer, Buffer.alloc((4 - (buffer.length % 4)) % 4)]);
  chunks.push(padded);
  bufferViews.push({ buffer: 0, byteOffset: length, byteLength: buffer.length, ...(target && { target }) });
  length += padded.length;
  return bufferViews.length - 1;
}

function accessor(array, size, isPosition) {
  const entry = {
    bufferView: view(array, size ? 34962 : 34963),
    componentType: size ? 5126 : 5123,
    count: array.length / (size || 1),
    type: { 0: "SCALAR", 2: "VEC2", 3: "VEC3" }[size],
  };
  if (isPosition) {
    entry.min = [Infinity, Infinity, Infinity];
    entry.max = [-Infinity, -Infinity, -Infinity];
    array.forEach((v, i) => {
      entry.min[i % 3] = Math.min(entry.min[i % 3], v);
      entry.max[i % 3] = Math.max(entry.max[i % 3], v);
    });
  }
  accessors.push(entry);
  return accessors.length - 1;
}

const mesh = (name, source, material) => ({
  name,
  primitives: [
    {
      attributes: {
        POSITION: accessor(source.getAttribute("position").array, 3, true),
        NORMAL: accessor(source.getAttribute("normal").array, 3),
        TEXCOORD_0: accessor(source.getAttribute("uv").array, 2),
      },
      ...(source.index && { indices: accessor(new Uint16Array(source.index.array), 0) }),
      material,
    },
  ],
});

const linear = (hex) => [...new Color(hex).toArray(), 1];
const meshes = [
  mesh("SK", createSolid([geometry.s, geometry.k]), 0),
  mesh("Orbit", new TorusGeometry(2.32, 0.045, 8, 96), 1),
  mesh("Orbit node", new SphereGeometry(0.17, 24, 16), 2),
];

const ramp = await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="2"><linearGradient id="g"><stop stop-color="${color.purple}"/><stop offset=".55" stop-color="${color.blue}"/><stop offset="1" stop-color="${color.cyan}"/></linearGradient><rect width="256" height="2" fill="url(#g)"/></svg>`,
  ),
)
  .png()
  .toBuffer();
const image = view(ramp);

/* Same tilt as orbit.ts: turned 28 degrees in the picture plane, then laid back. */
const quaternion = ([x1, , , w1], [, , z2, w2]) => [x1 * w2, x1 * z2, w1 * z2, w1 * w2];
const half = (radians) => [Math.sin(radians / 2), Math.cos(radians / 2)];
const [sx, cx] = half(-Math.PI / 2 + 0.44);
const [sz, cz] = half((28 * Math.PI) / 180);

const json = {
  asset: { version: "2.0", generator: "scripts/brand/build-glb.mjs" },
  scene: 0,
  scenes: [{ name: "SK logo", nodes: [0, 1] }],
  nodes: [
    { name: "SK", mesh: 0 },
    { name: "Orbit", mesh: 1, rotation: quaternion([sx, 0, 0, cx], [0, 0, sz, cz]), children: [2] },
    { name: "Orbit node", mesh: 2, translation: [2.09, 1.01, 0] },
  ],
  meshes,
  materials: [
    {
      name: "Brand metal",
      pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 1, roughnessFactor: 0.18 },
    },
    { name: "Silver", pbrMetallicRoughness: { baseColorFactor: linear(color.silver), metallicFactor: 1, roughnessFactor: 0.16 } },
    {
      name: "Cyan node",
      pbrMetallicRoughness: { baseColorFactor: linear(color.cyan), metallicFactor: 0, roughnessFactor: 0.3 },
      emissiveFactor: linear(color.cyan).slice(0, 3).map((v) => v * 0.5),
    },
  ],
  textures: [{ source: 0, sampler: 0 }],
  samplers: [{ magFilter: 9729, minFilter: 9729, wrapS: 33071, wrapT: 33071 }],
  images: [{ bufferView: image, mimeType: "image/png", name: "Brand gradient" }],
  accessors,
  bufferViews,
  buffers: [{ byteLength: length }],
};

const text = Buffer.from(JSON.stringify(json));
const head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, " ")]);
const body = Buffer.concat(chunks);
const chunkHeader = (size, type) => {
  const b = Buffer.alloc(8);
  b.writeUInt32LE(size, 0);
  b.write(type, 4, "latin1");
  return b;
};
const header = Buffer.alloc(12);
header.write("glTF", 0, "latin1");
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + head.length + 8 + body.length, 8);
writeFileSync(
  new URL("../../public/brand/3d/sk-logo.glb", import.meta.url),
  Buffer.concat([header, chunkHeader(head.length, "JSON"), head, chunkHeader(body.length, "BIN\0"), body]),
);
console.log(`sk-logo.glb: ${Math.round((28 + head.length + body.length) / 1024)} KB`);
