import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MarkdownTool } from "./markdown-tool";

export const metadata = toolMetadata("markdown-preview");

export default function Page() {
  return (
    <ToolPage slug="markdown-preview">
      <MarkdownTool />
    </ToolPage>
  );
}
