import type { NextConfig } from "next";

// Static export: every page is pre-rendered at build time from the pipeline JSON and served by
// Cloudflare Workers Static Assets; the FastAPI Worker only handles /api/*.
const config: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
  // The site has two root layouts (zh at /, en at /en), so the 404 for unmatched URLs comes from
  // app/global-not-found.tsx; Next marks the file convention experimental.
  experimental: { globalNotFound: true },
};

export default config;
