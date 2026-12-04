import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BreakoutTool } from "./breakout-tool";

export const metadata = toolMetadata("breakout");

export default function Page() {
  return (
    <ToolPage slug="breakout">
      <BreakoutTool />
    </ToolPage>
  );
}
