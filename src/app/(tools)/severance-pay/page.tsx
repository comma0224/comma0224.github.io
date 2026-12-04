import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SeveranceTool } from "./severance-tool";

export const metadata = toolMetadata("severance-pay");

export default function Page() {
  return (
    <ToolPage slug="severance-pay">
      <SeveranceTool />
    </ToolPage>
  );
}
