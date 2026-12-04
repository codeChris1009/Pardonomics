import { TrendsPage, trendsMetadata } from "@/views/trends";

export const metadata = trendsMetadata("en");

export default function Page() {
  return <TrendsPage lang="en" />;
}
