import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { EscapeTool } from "./escape-tool";

export const metadata = toolMetadata("string-escape");

export default function Page() {
  return (
    <ToolPage slug="string-escape">
      <EscapeTool />
    </ToolPage>
  );
}
