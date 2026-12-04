import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RoundingTool } from "./rounding-tool";

export const metadata = toolMetadata("rounding-calculator");

export default function Page() {
  return (
    <ToolPage slug="rounding-calculator">
      <RoundingTool />
    </ToolPage>
  );
}
