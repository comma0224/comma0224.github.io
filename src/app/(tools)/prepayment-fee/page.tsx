import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PrepayTool } from "./prepay-tool";

export const metadata = toolMetadata("prepayment-fee");

export default function Page() {
  return (
    <ToolPage slug="prepayment-fee">
      <PrepayTool />
    </ToolPage>
  );
}
