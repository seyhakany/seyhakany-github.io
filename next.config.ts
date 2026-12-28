import type { NextConfig } from "next";

// GitHub Pages serves this site from a sub-path. The deploy workflow passes it in;
// local builds are served from the root.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // Writes /identity/index.html, which GitHub Pages serves with or without the slash.
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  // The classic and new versions have separate root layouts, so the 404 page needs its own.
  experimental: { globalNotFound: true },
  // Static hosting has no image optimisation server.
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
