import type { NextConfig } from "next";

// GitHub Pages serves this site from a sub-path. The deploy workflow passes it in;
// local builds are served from the root.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  poweredByHeader: false,
  reactStrictMode: true,
  // Static hosting has no image optimisation server.
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
