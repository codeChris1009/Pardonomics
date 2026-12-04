import { Shell, shellMetadata } from "@/components/Shell";

export { viewport } from "@/components/Shell";
export const metadata = shellMetadata("zh");

/** Root layout for the Traditional Chinese site at /. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell lang="zh">{children}</Shell>;
}
