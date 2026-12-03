// Site-wide settings; override at build time with NEXT_PUBLIC_* env vars.
export const SITE = {
  name: "Pardonomics 火雞經濟學",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://pardonomics.siriusrop.workers.dev",
  repo: process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/codeChris1009/Pardonomics",
  apiDocs: "/api/docs",
};
