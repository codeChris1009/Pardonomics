import { Shell, shellMetadata } from "@/components/Shell";

export { viewport } from "@/components/Shell";
export const metadata = shellMetadata("en");

/** Root layout for the English site under /en. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell lang="en">{children}</Shell>;
}
