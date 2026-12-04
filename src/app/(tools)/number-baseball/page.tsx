import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BaseballTool } from "./baseball-tool";

export const metadata = toolMetadata("number-baseball");

export default function Page() {
  return (
    <ToolPage slug="number-baseball">
      <BaseballTool />
    </ToolPage>
  );
}
