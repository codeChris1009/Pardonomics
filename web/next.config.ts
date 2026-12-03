import type { NextConfig } from "next";

// Static export: every page is pre-rendered at build time from the pipeline JSON and served by
// Cloudflare Workers Static Assets; the FastAPI Worker only handles /api/*.
const config: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;
