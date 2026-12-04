import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { StepTool } from "./step-tool";

export const metadata = toolMetadata("step-counter");

export default function Page() {
  return (
    <ToolPage slug="step-counter">
      <StepTool />
    </ToolPage>
  );
}
