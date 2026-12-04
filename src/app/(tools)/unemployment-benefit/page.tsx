import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BenefitTool } from "./benefit-tool";

export const metadata = toolMetadata("unemployment-benefit");

export default function Page() {
  return (
    <ToolPage slug="unemployment-benefit">
      <BenefitTool />
    </ToolPage>
  );
}
