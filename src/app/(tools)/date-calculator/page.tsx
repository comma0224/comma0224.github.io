import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DateTool } from "./date-tool";

export const metadata = toolMetadata("date-calculator");

export default function Page() {
  return (
    <ToolPage slug="date-calculator">
      <DateTool />
    </ToolPage>
  );
}
