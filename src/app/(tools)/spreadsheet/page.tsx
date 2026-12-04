import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SpreadsheetTool } from "./spreadsheet-tool";

export const metadata = toolMetadata("spreadsheet");

export default function Page() {
  return (
    <ToolPage slug="spreadsheet">
      <SpreadsheetTool />
    </ToolPage>
  );
}
