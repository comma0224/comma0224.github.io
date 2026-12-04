import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DrawCircleTool } from "./draw-circle-tool";

export const metadata = toolMetadata("draw-circle");

export default function Page() {
  return (
    <ToolPage slug="draw-circle">
      <DrawCircleTool />
    </ToolPage>
  );
}
