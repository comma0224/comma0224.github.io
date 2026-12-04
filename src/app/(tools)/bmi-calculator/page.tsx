import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BmiTool } from "./bmi-tool";

export const metadata = toolMetadata("bmi-calculator");

export default function Page() {
  return (
    <ToolPage slug="bmi-calculator">
      <BmiTool />
    </ToolPage>
  );
}
