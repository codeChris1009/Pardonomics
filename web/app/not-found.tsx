import Link from "next/link";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-6xl font-semibold">404</p>
      <p className="mt-3 text-ink-2">這隻火雞不在名單上, 可能已經被赦免了</p>
      <Tip label="回到首頁" className="mt-6">
        <Link
          href="/"
          className="press inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink"
        >
          <Icon name="turkey" className="text-base" />
          回首頁
        </Link>
      </Tip>
    </div>
  );
}
