import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DiffTool } from "./diff-tool";

export const metadata = toolMetadata("text-diff");

export default function Page() {
  return (
    <ToolPage slug="text-diff">
      <DiffTool />
    </ToolPage>
  );
}
