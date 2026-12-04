import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SqlTool } from "./sql-tool";

export const metadata = toolMetadata("sql-formatter");

export default function Page() {
  return (
    <ToolPage slug="sql-formatter">
      <SqlTool />
    </ToolPage>
  );
}
