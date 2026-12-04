import Link from "next/link";
import { AlphaHeatmap } from "@/components/AlphaHeatmap";
import { GradeBadge } from "@/components/GradeBadge";
import { Icon } from "@/components/icon/Icon";
import { Tip } from "@/components/icon/Tip";
import { IndicatorCard } from "@/components/IndicatorCard";
import { TerrainLoader } from "@/components/TerrainLoader";
import { Card, Section, Signed, Stat } from "@/components/ui";
import { dataset } from "@/lib/data";
import { GRADE_LABEL, HORIZONS, pct, plainPct } from "@/lib/format";

export default function Home() {
  const { indicators, reading, meta, years } = dataset();
  const graded = indicators.filter((i) => i.grade);
  const significant = graded.filter((i) => i.grade === "significant");
  const fragile = graded.filter((i) => i.grade === "fragile");
  const spx6 = indicators.find((i) => i.id === "gobblealpha.spx.6m");
  const cells = meta.assets.flatMap((a, row) =>
    HORIZONS.flatMap((h, col) => {
      const v = indicators.find((i) => i.id === `gobblealpha.${a.key}.${h}`)?.effect;
      return v == null ? [] : [{ row, col, value: v }];
    }),
  );
  const latest = years[years.length - 1];

  return (
    <>
      <section className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
            Turquant → Turketrics → GobbleAlpha
          </p>
          <h1 className="mt-3 font-display text-[1.7rem] font-semibold leading-[1.2] tracking-tight sm:text-5xl">
            <span className="block">白宮每年赦免一隻火雞,</span>
            <span className="block">華爾街有沒有跟著被赦免?</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-2">
            以 Turquant 火雞量化萃取火雞體重、名字、產地與典禮笑聲, 交給 Turketrics 火雞計量做排列檢定與多重檢定校正,
            最後輸出 GobbleAlpha 咯咯超額報酬: 感恩節後 1 週到 12 個月, 九種市場的表現
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Tip label="全部指標, 可篩選與搜尋">
              <Link href="/indicators" className="press inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-ink shadow-sm hover:shadow-md">
                <Icon name="lab" className="text-base" />
                進入指標實驗室
              </Link>
            </Tip>
            <Tip label="1987 年起每一隻火雞">
              <Link href="/turkeys" className="press inline-flex items-center gap-2 rounded-full border border-line bg-card px-5 py-2.5 text-sm font-semibold hover:border-feather">
                <Icon name="book" className="text-base" />
                翻閱火雞年鑑
              </Link>
            </Tip>
            <Tip label="每個數值與指標代表什麼">
              <Link href="/glossary" className="press inline-flex items-center gap-2 rounded-full border border-line bg-card px-5 py-2.5 text-sm font-semibold hover:border-feather">
                <Icon name="glossary" className="text-base" />
                指標辭典
              </Link>
            </Tip>
          </div>
        </div>
        <div className="relative h-[280px] min-w-0 sm:h-[380px]">
          <TerrainLoader cells={cells} rows={meta.assets.length} cols={HORIZONS.length} />
          <p className="absolute bottom-2 left-3 text-[11px] text-ink-3">
            3D GobbleAlpha 地形: 9 種市場 x 5 個期間, 高度 = 超額報酬, 可拖曳旋轉
          </p>
        </div>
      </section>

      <section className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="turkey" hint="資料涵蓋的感恩節年份數" label="受赦免火雞年份" value={`${years.length}`} note={`${years[0]?.year}-${latest?.year}, 正式赦免始於 1989`} />
        <Stat icon="grid" hint="檢定過的指標總數 (因子 x 市場 x 期間)" label="指標數量" value={`${indicators.length}`} note={`${meta.n_resamples.toLocaleString()} 次排列/重抽樣`} />
        <Stat icon="check" hint="多重檢定校正後 q < 0.05 的指標數" label="統計顯著" value={`${significant.length}`} note="通過 BH-FDR 多重檢定校正" />
        <Stat icon="alpha" hint="感恩節後買進持有 6 個月, 比同年隨機一天多賺多少" label="標普 6 個月 GobbleAlpha" value={pct(spx6?.effect)} note={spx6?.grade ? `證據等級: ${GRADE_LABEL[spx6.grade]}` : undefined} />
      </section>

      <Section
        icon="turkey"
        title={`${reading.year} 年火雞讀數: ${reading.turkey} & ${reading.alternate}`}
        lead={`把今年的火雞丟進每一個分組因子, 看它落在哪一組、那一組歷史上之後 6 個月的標普 500 平均比全部年份多或少多少, ${reading.bullish} 個偏多、${reading.bearish} 個偏空; 純屬娛樂`}
      >
        <Card>
          <ul className="divide-y divide-line">
            {reading.signals.map((s) => {
              const w = Math.min(100, (Math.abs(s.tilt) / 0.06) * 100);
              return (
                <li key={s.id} className="-mx-2 grid grid-cols-[1fr_auto] items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-paper sm:grid-cols-[14rem_1fr_6rem_auto]">
                  <Link href={`/indicators/${s.id}`} className="text-sm font-medium hover:underline">
                    {s.name_zh}
                    <span className="ml-2 text-xs font-normal text-ink-3">{s.group}</span>
                  </Link>
                  <div className="col-span-2 row-start-2 flex h-2 overflow-hidden rounded-full bg-paper sm:col-span-1 sm:row-start-auto" aria-hidden>
                    <div className="w-1/2">
                      {s.tilt < 0 && <div className="grow-x ml-auto h-2 origin-right rounded-l-full bg-down" style={{ width: `${w}%` }} />}
                    </div>
                    <div className="w-1/2 border-l border-ink-3">
                      {s.tilt >= 0 && <div className="grow-x h-2 origin-left rounded-r-full bg-up" style={{ width: `${w}%` }} />}
                    </div>
                  </div>
                  <span className="text-right text-sm">
                    <Signed value={s.tilt} text={pct(s.tilt)} />
                  </span>
                  <span className="hidden sm:block">
                    <GradeBadge grade={s.grade} />
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-ink-3">
            全部年份平均 {pct(reading.overall_mean)}; 平均傾斜 {pct(reading.mean_tilt)}, 大多數訊號的證據等級是「純屬巧合」, 請當成星座運勢看待
          </p>
          <Tip label="偏多、偏空與傾斜怎麼算" align="start" className="mt-2">
            <Link href="/glossary#term-tilt" className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">
              <Icon name="info" className="text-sm" />
              這些數字代表什麼
            </Link>
          </Tip>
        </Card>
      </Section>

      <Section
        icon="trend"
        title="真的有的趨勢"
        lead="通過多重檢定的結果, 全都是赦免典禮本身的變化, 而不是股市, 總統越來越愛講笑話, 火雞名字越來越像菜單"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {significant.map((i) => (
            <IndicatorCard key={i.id} indicator={i} />
          ))}
        </div>
      </Section>

      {fragile.length > 0 && (
        <Section
          icon="alert"
          title="最像真的巧合"
          lead={`單看 p < 0.05 很誘人, 但同時測了 ${graded.length} 個假設, 校正後就不成立, 這就是 p-hacking 的長相`}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fragile.map((i) => (
              <IndicatorCard key={i.id} indicator={i} />
            ))}
          </div>
        </Section>
      )}

      <Section icon="alpha" title="GobbleAlpha 熱度圖" lead="感恩節後買進 vs 同一年隨便挑一天買進, 點任一格看每一年的長條圖">
        <Card>
          <AlphaHeatmap indicators={indicators} assets={meta.assets} />
        </Card>
      </Section>

      <Section icon="check" title="一句話結論">
        <Card className="text-sm leading-relaxed text-ink-2">
          <p>
            感恩節後 6 個月, 標普 500 有 {plainPct(spx6?.extra.hit ?? null)} 的年份上漲, 但同年隨機挑一天買進也有{" "}
            {plainPct(spx6?.extra.baseline_hit ?? null)}, 火雞沒有魔法, 股市長期本來就偏向上漲; 真正隨年份變化的,
            是白宮的幽默感與菜單式命名
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <GradeBadge grade="significant" align="start" />
            <GradeBadge grade="fragile" align="start" />
            <GradeBadge grade="weak" align="start" />
            <GradeBadge grade="noise" align="start" />
          </div>
        </Card>
      </Section>
    </>
  );
}
