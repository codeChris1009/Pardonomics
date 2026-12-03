import Link from "next/link";
import { FAMILY_LABEL } from "@/lib/format";
import type { Indicator } from "@/lib/schemas";
import { GradeBadge } from "./GradeBadge";
import { IndicatorChart } from "./IndicatorChart";

export function IndicatorCard({ indicator }: { indicator: Indicator }) {
  return (
    <article className="lift reveal relative flex min-w-0 flex-col rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] text-ink-3">{FAMILY_LABEL[indicator.family]}</p>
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
      <Link href={`/indicators/${indicator.id}`} className="press mt-3 self-start text-xs font-medium text-brand hover:underline">
        看細節 →
      </Link>
    </article>
  );
}
