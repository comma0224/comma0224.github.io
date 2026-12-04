import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { GitignoreTool } from "./gitignore-tool";

export const metadata = toolMetadata("gitignore-generator");

export default function Page() {
  return (
    <ToolPage slug="gitignore-generator">
      <GitignoreTool />
    </ToolPage>
  );
}
