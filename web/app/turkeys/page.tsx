import type { Metadata } from "next";
import { TurkeyTable } from "@/components/TurkeyTable";
import { PageHeader } from "@/components/ui";
import { load } from "@/lib/data";

export const metadata: Metadata = { title: "火雞年鑑" };

export default function TurkeysPage() {
  const years = load("years");
  return (
    <>
      <PageHeader kicker="Turkey Almanac" title="火雞年鑑">
        1987 年至今每一隻白宮火雞: 名字、候補、體重、產地、退休去處、典禮演講的笑聲次數、AFBF 感恩節晚餐成本, 以及之後的標普 500
        「待定」代表那段持有期間還沒走完
      </PageHeader>
      <TurkeyTable rows={years} />
    </>
  );
}
