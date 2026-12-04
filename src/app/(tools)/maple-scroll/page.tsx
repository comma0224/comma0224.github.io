import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ScrollTool } from "./scroll-tool";

export const metadata = toolMetadata("maple-scroll");

export default function Page() {
  return (
    <ToolPage slug="maple-scroll">
      <ScrollTool />
    </ToolPage>
  );
}
