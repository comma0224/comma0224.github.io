import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MermaidTool } from "./mermaid-tool";

export const metadata = toolMetadata("mermaid");

export default function Page() {
  return (
    <ToolPage slug="mermaid">
      <MermaidTool />
    </ToolPage>
  );
}
