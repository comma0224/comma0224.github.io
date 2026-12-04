import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SalaryTool } from "./salary-tool";

export const metadata = toolMetadata("salary-calculator");

export default function Page() {
  return (
    <ToolPage slug="salary-calculator">
      <SalaryTool />
    </ToolPage>
  );
}
