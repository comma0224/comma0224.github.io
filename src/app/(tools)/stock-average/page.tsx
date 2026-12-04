import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { StockTool } from "./stock-tool";

export const metadata = toolMetadata("stock-average");

export default function Page() {
  return (
    <ToolPage slug="stock-average">
      <StockTool />
    </ToolPage>
  );
}
