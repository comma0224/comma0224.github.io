import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { EditorTool } from "./editor-tool";

export const metadata = toolMetadata("image-editor");

export default function Page() {
  return (
    <ToolPage slug="image-editor">
      <EditorTool />
    </ToolPage>
  );
}
