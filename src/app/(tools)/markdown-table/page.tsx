import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TableTool } from "./table-tool";

export const metadata = toolMetadata("markdown-table");

export default function Page() {
  return (
    <ToolPage slug="markdown-table">
      <TableTool />
    </ToolPage>
  );
}
