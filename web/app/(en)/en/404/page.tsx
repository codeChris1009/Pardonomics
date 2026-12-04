import { NotFoundPage } from "@/views/not-found";

// Exported as out/en/404.html: Cloudflare's 404-page handling serves the nearest 404.html, so
// unmatched URLs under /en get the English page instead of the root (Chinese) one.
export const metadata = { title: "404", robots: { index: false } };

export default function Page() {
  return <NotFoundPage lang="en" />;
}
