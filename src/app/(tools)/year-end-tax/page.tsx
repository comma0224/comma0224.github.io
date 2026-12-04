import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TaxTool } from "./tax-tool";

export const metadata = toolMetadata("year-end-tax");

export default function Page() {
  return (
    <ToolPage slug="year-end-tax">
      <TaxTool />
    </ToolPage>
  );
}
