import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { JsonTool } from "./json-tool";

export const metadata = toolMetadata("json-formatter");

export default function Page() {
  return (
    <ToolPage slug="json-formatter">
      <JsonTool />
    </ToolPage>
  );
}
