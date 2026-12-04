import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FeeTool } from "./fee-tool";

export const metadata = toolMetadata("brokerage-fee");

export default function Page() {
  return (
    <ToolPage slug="brokerage-fee">
      <FeeTool />
    </ToolPage>
  );
}
