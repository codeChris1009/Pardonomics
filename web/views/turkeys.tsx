import type { Metadata } from "next";
import { TurkeyTable } from "@/components/TurkeyTable";
import { PageHeader } from "@/components/ui";
import { load } from "@/lib/data";
import { alternates, type L, type Lang } from "@/lib/i18n";

const T = {
  title: { zh: "火雞年鑑", en: "Turkey Almanac" },
  lead: {
    zh: "1987 年至今每一隻白宮火雞: 名字、候補、體重、產地、退休去處、典禮演講的笑聲次數、AFBF 感恩節晚餐成本, 以及之後的標普 500; 「待定」代表那段持有期間還沒走完",
    en: "Every White House turkey since 1987: name, alternate, weight, origin, retirement home, laughs in the ceremony speech, the AFBF Thanksgiving dinner cost and the S&P 500 afterwards. “Pending” means that holding period has not finished yet",
  },
} satisfies Record<string, L>;

export function turkeysMetadata(lang: Lang): Metadata {
  return { title: T.title[lang], alternates: alternates(lang, "/turkeys") };
}

export function TurkeysPage({ lang }: { lang: Lang }) {
  return (
    <>
      <PageHeader kicker={lang === "zh" ? "Turkey Almanac" : undefined} title={T.title[lang]}>
        {T.lead[lang]}
      </PageHeader>
      <TurkeyTable rows={load("years")} />
    </>
  );
}
