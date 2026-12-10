import type { L } from "./i18n";

// Site-wide settings; override at build time with NEXT_PUBLIC_* env vars.
export const SITE = {
  name: { zh: "Pardonomics 火雞經濟學", en: "Pardonomics" } satisfies L,
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://pardonomics.susx.workers.dev",
  repo: process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/codeChris1009/Pardonomics",
  apiDocs: "/api/docs",
  /** The link preview picture; the portfolio takes it and serves it at an address that stays */
  ogImage: "https://susx-meiou.susx.workers.dev/og/Pardonomics.jpg",
};
