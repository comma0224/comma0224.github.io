import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MentalMathTool } from "./mental-math-tool";

export const metadata = toolMetadata("mental-math");

export default function Page() {
  return (
    <ToolPage slug="mental-math">
      <MentalMathTool />
    </ToolPage>
  );
}
