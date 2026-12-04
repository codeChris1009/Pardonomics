import { TurkeysPage, turkeysMetadata } from "@/views/turkeys";

export const metadata = turkeysMetadata("en");

export default function Page() {
  return <TurkeysPage lang="en" />;
}
