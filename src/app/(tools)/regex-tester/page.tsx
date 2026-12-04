import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RegexTool } from "./regex-tool";

export const metadata = toolMetadata("regex-tester");

export default function Page() {
  return (
    <ToolPage slug="regex-tester">
      <RegexTool />
    </ToolPage>
  );
}
