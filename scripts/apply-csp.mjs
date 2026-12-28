// GitHub Pages cannot send custom headers, so the Content Security Policy is written
// into each exported page. Inline scripts are allowed by hash, never by 'unsafe-inline'.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const outDir = path.resolve(process.argv[2] ?? "out");
const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;

export function buildPolicy(html) {
  const hashes = new Set();
  for (const [, attributes, code] of html.matchAll(INLINE_SCRIPT)) {
    if (/type="application\/(ld\+)?json"/.test(attributes)) continue;
    hashes.add(`'sha256-${createHash("sha256").update(code).digest("base64")}'`);
  }
  return [
    "default-src 'none'",
    `script-src 'self' ${[...hashes].join(" ")}`.trim(),
    // Motion and React set inline style attributes, which cannot be hashed.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export function applyPolicy(html) {
  const charset = /<meta charSet="utf-8"\s*\/?>/i;
  if (!charset.test(html)) throw new Error("No charset meta tag to place the policy after");
  return html.replace(
    charset,
    (tag) => `${tag}<meta http-equiv="Content-Security-Policy" content="${buildPolicy(html)}"/>`,
  );
}

if (import.meta.filename === process.argv[1]) {
  const files = await readdir(outDir, { recursive: true });
  const pages = files.filter((file) => file.endsWith(".html"));
  if (pages.length === 0) throw new Error(`No pages found in ${outDir}`);
  for (const page of pages) {
    const file = path.join(outDir, page);
    await writeFile(file, applyPolicy(await readFile(file, "utf8")));
  }
  console.log(`Content Security Policy added to ${pages.length} pages`);
}
