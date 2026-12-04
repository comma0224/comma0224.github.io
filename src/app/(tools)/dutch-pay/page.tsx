import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DutchTool } from "./dutch-tool";

export const metadata = toolMetadata("dutch-pay");

export default function Page() {
  return (
    <ToolPage slug="dutch-pay">
      <DutchTool />
    </ToolPage>
  );
}
