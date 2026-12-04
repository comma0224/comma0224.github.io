import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BillTool } from "./bill-tool";

export const metadata = toolMetadata("electricity-bill");

export default function Page() {
  return (
    <ToolPage slug="electricity-bill">
      <BillTool />
    </ToolPage>
  );
}
