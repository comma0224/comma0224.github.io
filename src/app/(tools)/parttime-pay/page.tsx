import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PayTool } from "./pay-tool";

export const metadata = toolMetadata("parttime-pay");

export default function Page() {
  return (
    <ToolPage slug="parttime-pay">
      <PayTool />
    </ToolPage>
  );
}
