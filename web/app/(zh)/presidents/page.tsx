import { PresidentsPage, presidentsMetadata } from "@/views/presidents";

export const metadata = presidentsMetadata("zh");

export default function Page() {
  return <PresidentsPage lang="zh" />;
}
