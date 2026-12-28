// Serves the exported site locally, under the same sub-path GitHub Pages uses when
// PAGES_BASE_PATH is set.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { createGzip } from "node:zlib";

const root = path.resolve("out");
const basePath = process.env.PAGES_BASE_PATH ?? "";
const port = Number(process.env.PORT ?? 3000);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".webmanifest": "application/manifest+json",
  ".glb": "model/gltf-binary",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};

async function resolveFile(urlPath) {
  if (!urlPath.startsWith(basePath)) return null;
  const relative = decodeURIComponent(urlPath.slice(basePath.length)) || "/";
  const file = path.join(root, relative.endsWith("/") ? `${relative}index.html` : relative);
  if (!file.startsWith(root + path.sep)) return null;
  const info = await stat(file).catch(() => null);
  return info?.isFile() ? file : null;
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, "http://localhost");
    const file = await resolveFile(pathname);
    const served = file ?? path.join(root, "404.html");
    const extension = path.extname(served);
    const compress =
      /\.(html|js|css|json|svg|txt|xml)$/.test(extension) &&
      /\bgzip\b/.test(request.headers["accept-encoding"] ?? "");
    response.writeHead(file ? 200 : 404, {
      "Content-Type": types[extension] ?? "application/octet-stream",
      "Cache-Control": "max-age=600",
      ...(compress && { "Content-Encoding": "gzip" }),
    });
    const stream = createReadStream(served);
    if (compress) stream.pipe(createGzip()).pipe(response);
    else stream.pipe(response);
  } catch {
    response.writeHead(400).end();
  }
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}${basePath}/`));
