import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PeriodTool } from "./period-tool";

export const metadata = toolMetadata("period-calculator");

export default function Page() {
  return (
    <ToolPage slug="period-calculator">
      <PeriodTool />
    </ToolPage>
  );
}
