import type { Metadata } from "next";
import { IndicatorExplorer } from "@/components/IndicatorExplorer";
import { PageHeader } from "@/components/ui";
import { load } from "@/lib/data";
import { alternates, type L, type Lang } from "@/lib/i18n";

const T = {
  title: { zh: "Indicator Lab 指標實驗室", en: "Indicator Lab" },
  lead: {
    zh: "每個指標回答一個問題, 例如「火雞越重, 之後股市越肥嗎?」, 點進去看每一年的資料點、p 值、q 值與證據等級; 所有預測型檢定放在同一個 Benjamini-Hochberg 池子裡校正, 測越多, 門檻越嚴",
    en: "Each indicator answers one question, such as “does a heavier turkey mean a fatter market?”. Open one for every year's data points, the p-value, q-value and evidence grade. All predictive tests are corrected together in one Benjamini-Hochberg pool: the more we test, the higher the bar",
  },
} satisfies Record<string, L>;

export function indicatorsMetadata(lang: Lang): Metadata {
  return { title: T.title[lang], alternates: alternates(lang, "/indicators") };
}

export function IndicatorsPage({ lang }: { lang: Lang }) {
  return (
    <>
      <PageHeader title={T.title[lang]}>{T.lead[lang]}</PageHeader>
      <IndicatorExplorer indicators={load("indicators")} />
    </>
  );
}
