import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DiffTool } from "./diff-tool";

export const metadata = toolMetadata("json-diff");

export default function Page() {
  return (
    <ToolPage slug="json-diff">
      <DiffTool />
    </ToolPage>
  );
}
