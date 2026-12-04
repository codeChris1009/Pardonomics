import { GlossaryPage, glossaryMetadata } from "@/views/glossary";

export const metadata = glossaryMetadata("zh");

export default function Page() {
  return <GlossaryPage lang="zh" />;
}
