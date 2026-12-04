import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { LoanTool } from "./loan-tool";

export const metadata = toolMetadata("loan-calculator");

export default function Page() {
  return (
    <ToolPage slug="loan-calculator">
      <LoanTool />
    </ToolPage>
  );
}
