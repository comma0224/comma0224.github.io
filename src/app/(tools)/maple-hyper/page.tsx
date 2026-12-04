import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { HyperTool } from "./hyper-tool";

export const metadata = toolMetadata("maple-hyper");

export default function Page() {
  return (
    <ToolPage slug="maple-hyper">
      <HyperTool />
    </ToolPage>
  );
}
