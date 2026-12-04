import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PinballTool } from "./pinball-tool";

export const metadata = toolMetadata("pinball");

export default function Page() {
  return (
    <ToolPage slug="pinball">
      <PinballTool />
    </ToolPage>
  );
}
