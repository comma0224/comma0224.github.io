import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RatioTool } from "./ratio-tool";

export const metadata = toolMetadata("ratio-calculator");

export default function Page() {
  return (
    <ToolPage slug="ratio-calculator">
      <RatioTool />
    </ToolPage>
  );
}
