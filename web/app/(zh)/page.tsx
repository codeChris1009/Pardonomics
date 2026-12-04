import { HomePage, homeMetadata } from "@/views/home";

export const metadata = homeMetadata("zh");

export default function Page() {
  return <HomePage lang="zh" />;
}
