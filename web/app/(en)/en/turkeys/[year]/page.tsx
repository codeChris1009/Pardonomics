import { TurkeyYearPage, type YearParams, yearMetadata, yearParams } from "@/views/turkey-year";

export const dynamicParams = false;
export const generateStaticParams = yearParams;

export function generateMetadata(props: YearParams) {
  return yearMetadata(props, "en");
}

export default function Page(props: YearParams) {
  return <TurkeyYearPage {...props} lang="en" />;
}
