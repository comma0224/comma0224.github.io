import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TransparentTool } from "./transparent-tool";

export const metadata = toolMetadata("color-to-transparent");

export default function Page() {
  return (
    <ToolPage slug="color-to-transparent">
      <TransparentTool />
    </ToolPage>
  );
}
