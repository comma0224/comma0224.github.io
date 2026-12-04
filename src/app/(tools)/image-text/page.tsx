import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TextTool } from "./text-tool";

export const metadata = toolMetadata("image-text");

export default function Page() {
  return (
    <ToolPage slug="image-text">
      <TextTool />
    </ToolPage>
  );
}
