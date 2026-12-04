import { Shell } from "@/components/Shell";
import { NotFoundPage } from "@/views/not-found";

export { viewport } from "@/components/Shell";
export const metadata = { title: "404 | Pardonomics" };

// Two root layouts ((zh) and (en)) leave no single layout to build a site-wide 404 from, so
// unmatched URLs get this page: the Chinese shell, since Chinese is the default language.
export default function GlobalNotFound() {
  return (
    <Shell lang="zh">
      <NotFoundPage lang="zh" />
    </Shell>
  );
}
