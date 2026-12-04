import Link from "next/link";
import { FAMILY_LABEL } from "@/lib/format";
import { FAMILY_INFO } from "@/lib/glossary";
import type { Indicator } from "@/lib/schemas";
import { GradeBadge } from "./GradeBadge";
import { Icon } from "./icon/Icon";
import { Tip } from "./icon/Tip";
import { IndicatorChart } from "./IndicatorChart";

export function IndicatorCard({ indicator }: { indicator: Indicator }) {
  const family = FAMILY_INFO[indicator.family];
  return (
    <article className="lift reveal relative flex min-w-0 flex-col rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Tip label={`${FAMILY_LABEL[indicator.family]}: ${family.one}`} align="start">
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-3">
              <Icon name={family.icon} className="text-[13px]" />
              {FAMILY_LABEL[indicator.family]}
            </span>
          </Tip>
          <h3 className="mt-0.5 font-semibold leading-snug">
            <Link href={`/indicators/${indicator.id}`} className="hover:underline">
              {indicator.name_zh}
            </Link>
          </h3>
          {indicator.target && <p className="text-[11px] text-ink-3">{indicator.name_en}</p>}
        </div>
        <GradeBadge grade={indicator.grade} />
      </div>
      <div className="mt-3">
        <IndicatorChart indicator={indicator} compact />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink-2">{indicator.summary_zh}</p>
      <Tip label="看完整圖表、統計量與白話說明" align="start" className="mt-3 self-start">
        <Link href={`/indicators/${indicator.id}`} className="press inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">
          看細節
          <Icon name="arrow" className="text-sm" />
        </Link>
      </Tip>
    </article>
  );
}
