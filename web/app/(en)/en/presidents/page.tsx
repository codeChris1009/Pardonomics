import { PresidentsPage, presidentsMetadata } from "@/views/presidents";

export const metadata = presidentsMetadata("en");

export default function Page() {
  return <PresidentsPage lang="en" />;
}
