import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PercentTool } from "./percent-tool";

export const metadata = toolMetadata("percent-calculator");

export default function Page() {
  return (
    <ToolPage slug="percent-calculator">
      <PercentTool />
    </ToolPage>
  );
}
