import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { VatTool } from "./vat-tool";

export const metadata = toolMetadata("vat-calculator");

export default function Page() {
  return (
    <ToolPage slug="vat-calculator">
      <VatTool />
    </ToolPage>
  );
}
