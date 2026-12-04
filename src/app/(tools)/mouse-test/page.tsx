import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MouseTool } from "./mouse-tool";

export const metadata = toolMetadata("mouse-test");

export default function Page() {
  return (
    <ToolPage slug="mouse-test">
      <MouseTool />
    </ToolPage>
  );
}
