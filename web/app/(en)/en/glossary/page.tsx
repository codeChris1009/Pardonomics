import { GlossaryPage, glossaryMetadata } from "@/views/glossary";

export const metadata = glossaryMetadata("en");

export default function Page() {
  return <GlossaryPage lang="en" />;
}
