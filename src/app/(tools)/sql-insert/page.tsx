import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { InsertTool } from "./insert-tool";

export const metadata = toolMetadata("sql-insert");

export default function Page() {
  return (
    <ToolPage slug="sql-insert">
      <InsertTool />
    </ToolPage>
  );
}
