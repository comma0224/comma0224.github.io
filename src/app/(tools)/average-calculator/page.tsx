import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { AverageTool } from "./average-tool";

export const metadata = toolMetadata("average-calculator");

export default function Page() {
  return (
    <ToolPage slug="average-calculator">
      <AverageTool />
    </ToolPage>
  );
}
