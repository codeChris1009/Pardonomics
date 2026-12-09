import Link from "next/link";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { type L, type Lang, to } from "@/lib/i18n";
import { WORD } from "@/lib/words";

const T = {
  lost: { zh: "這隻火雞不在名單上, 可能已經被赦免了", en: "This turkey is not on the list. It may already have been pardoned" },
  home: { zh: "回 Pardonomics 首頁", en: "Back to the Pardonomics home page" },
} satisfies Record<string, L>;

export function NotFoundPage({ lang }: { lang: Lang }) {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-6xl font-semibold">404</p>
      <p className="mt-3 text-ink-2">{T.lost[lang]}</p>
      <Tip label={T.home[lang]} className="mt-6">
        <Link
          href={to(lang, "/")}
          className="press inline-flex min-h-11 items-center justify-center gap-2 rounded-ctl bg-brand px-4 text-sm font-semibold text-brand-ink"
        >
          <Icon name="turkey" className="text-xl" word={WORD.home[lang]} />
        </Link>
      </Tip>
    </div>
  );
}
