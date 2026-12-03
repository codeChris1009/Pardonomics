import type { Metadata } from "next";
import { IndicatorExplorer } from "@/components/IndicatorExplorer";
import { PageHeader } from "@/components/ui";
import { load } from "@/lib/data";

export const metadata: Metadata = { title: "指標實驗室" };

export default function IndicatorsPage() {
  const indicators = load("indicators");
  return (
    <>
      <PageHeader kicker="Indicator Lab" title="指標實驗室">
        每個指標回答一個問題, 例如「火雞越重, 之後股市越肥嗎?」, 點進去看每一年的資料點、p 值、q 值與證據等級
        所有預測型檢定放在同一個 Benjamini-Hochberg 池子裡校正, 測越多, 門檻越嚴
      </PageHeader>
      <IndicatorExplorer indicators={indicators} />
    </>
  );
}
