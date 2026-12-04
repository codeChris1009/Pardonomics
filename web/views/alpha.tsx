import type { Metadata } from "next";
import { AlphaExplorer } from "@/components/AlphaExplorer";
import { AlphaHeatmap } from "@/components/AlphaHeatmap";
import { Card, PageHeader, Section } from "@/components/ui";
import { load } from "@/lib/data";
import { alternates, type L, type Lang } from "@/lib/i18n";

const T = {
  title: { zh: "GobbleAlpha 咯咯超額報酬", en: "GobbleAlpha: the Thanksgiving excess return" },
  lead: {
    zh: "在感恩節前最後一個收盤價買進, 持有一段時間, 跟「同一年隨便挑一天買進、持有一樣久」比較, 差距就是 GobbleAlpha; 對照組保留每一年的多空氣候, 只打亂日期, 所以牛市年份不會被誤判成火雞的功勞",
    en: "Buy at the last close before Thanksgiving, hold for a while, and compare with buying on a random day of the same year and holding just as long: the gap is GobbleAlpha. The control keeps each year's market climate and only shuffles the date, so a bull-market year is not mistaken for the turkey's doing",
  },
  years: { zh: "Year by Year 逐年細看", en: "Year by year" },
  yearsLead: {
    zh: "每根長條是一年, 虛線是同年隨機買進的平均, 點或滑過長條看火雞名字",
    en: "Each bar is one year and the dashed line is the same-year random-start average; tap or hover a bar for the turkey's name",
  },
} satisfies Record<string, L>;

export function alphaMetadata(lang: Lang): Metadata {
  return { title: T.title[lang], alternates: alternates(lang, "/alpha") };
}

export function AlphaPage({ lang }: { lang: Lang }) {
  const indicators = load("indicators").filter((i) => i.family === "gobblealpha");
  const meta = load("meta");
  return (
    <>
      <PageHeader kicker="GobbleAlpha" title={T.title[lang]}>
        {T.lead[lang]}
      </PageHeader>
      <Card>
        <AlphaHeatmap indicators={indicators} assets={meta.assets} lang={lang} />
      </Card>
      <Section icon="calendar" title={T.years[lang]} lead={T.yearsLead[lang]}>
        <Card>
          <AlphaExplorer indicators={indicators} assets={meta.assets} />
        </Card>
      </Section>
    </>
  );
}
