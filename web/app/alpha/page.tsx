import type { Metadata } from "next";
import { AlphaExplorer } from "@/components/AlphaExplorer";
import { AlphaHeatmap } from "@/components/AlphaHeatmap";
import { Card, PageHeader, Section } from "@/components/ui";
import { load } from "@/lib/data";

export const metadata: Metadata = { title: "GobbleAlpha 咯咯超額報酬" };

export default function AlphaPage() {
  const indicators = load("indicators").filter((i) => i.family === "gobblealpha");
  const meta = load("meta");
  return (
    <>
      <PageHeader kicker="GobbleAlpha" title="GobbleAlpha 咯咯超額報酬">
        在感恩節前最後一個收盤價買進, 持有一段時間, 跟「同一年隨便挑一天買進、持有一樣久」比較
        差距就是 GobbleAlpha; 對照組保留每一年的多空氣候, 只打亂日期, 所以牛市年份不會被誤判成火雞的功勞
      </PageHeader>
      <Card>
        <AlphaHeatmap indicators={indicators} assets={meta.assets} />
      </Card>
      <Section icon="calendar" title="逐年細看" lead="每根長條是一年, 虛線是同年隨機買進的平均, 點或滑過長條看火雞名字">
        <Card>
          <AlphaExplorer indicators={indicators} assets={meta.assets} />
        </Card>
      </Section>
    </>
  );
}
