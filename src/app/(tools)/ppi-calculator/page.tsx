import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PpiTool } from "./ppi-tool";

export const metadata = toolMetadata("ppi-calculator");

export default function Page() {
  return (
    <ToolPage slug="ppi-calculator">
      <PpiTool />
    </ToolPage>
  );
}
