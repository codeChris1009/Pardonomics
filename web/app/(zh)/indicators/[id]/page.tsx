import { type IdParams, IndicatorPage, indicatorMetadata, indicatorParams } from "@/views/indicator";

export const dynamicParams = false;
export const generateStaticParams = indicatorParams;

export function generateMetadata(props: IdParams) {
  return indicatorMetadata(props, "zh");
}

export default function Page(props: IdParams) {
  return <IndicatorPage {...props} lang="zh" />;
}
