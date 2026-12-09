import Link from "next/link";
import { FAMILY_LABEL } from "@/lib/format";
import { FAMILY_ICON, glossary } from "@/lib/glossary";
import { type L, type Lang, pick, to } from "@/lib/i18n";
import type { Indicator } from "@/lib/schemas";
import { GradeBadge } from "./GradeBadge";
import { Icon } from "./icon/Icon";
import { Tip } from "./icon/Tip";
import { IndicatorChart } from "./IndicatorChart";

const T = {
  more: { zh: "看細節", en: "Details" },
  moreHint: { zh: "完整圖表、統計量與白話說明", en: "full chart, statistics and plain-language explanation" },
} satisfies Record<string, L>;

/** A chart card: its icons go without a word; each names itself in its tooltip and to screen readers. */
export function IndicatorCard({ indicator, lang }: { indicator: Indicator; lang: Lang }) {
  const family = FAMILY_LABEL[lang][indicator.family];
  const href = to(lang, `/indicators/${indicator.id}`);
  return (
    <article className="lift reveal relative flex min-w-0 flex-col rounded-box border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug">
            <Link href={href} className="hover:underline">
              {pick(indicator, "name", lang)}
            </Link>
          </h3>
          {lang === "zh" && indicator.target && <p className="text-[11px] text-ink-3">{indicator.name_en}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Tip label={`${family}: ${glossary(lang).families[indicator.family].one}`} align="end">
            <span className="inline-flex min-h-6 min-w-6 items-center justify-center text-ink-3">
              <Icon name={FAMILY_ICON[indicator.family]} className="text-[15px]" title={family} />
            </span>
          </Tip>
          <GradeBadge grade={indicator.grade} lang={lang} iconOnly />
        </div>
      </div>
      <div className="mt-3">
        <IndicatorChart indicator={indicator} compact />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink-2">{pick(indicator, "summary", lang)}</p>
      <Tip label={`${T.more[lang]}: ${T.moreHint[lang]}`} align="start" className="mt-3 self-start">
        <Link
          href={href}
          aria-label={T.more[lang]}
          className="press inline-flex min-h-7 min-w-7 items-center justify-center rounded-ctl text-brand hover:bg-paper"
        >
          <Icon name="arrow" className="text-base" />
        </Link>
      </Tip>
    </article>
  );
}
