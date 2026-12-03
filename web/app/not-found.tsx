import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-6xl font-semibold">404</p>
      <p className="mt-3 text-ink-2">這隻火雞不在名單上, 可能已經被赦免了</p>
      <Link href="/" className="press mt-6 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink">
        回首頁
      </Link>
    </div>
  );
}
