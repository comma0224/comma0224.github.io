import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SpeedTool } from "./speed-tool";

export const metadata = toolMetadata("speed-test");

export default function Page() {
  return (
    <ToolPage slug="speed-test">
      <SpeedTool />
    </ToolPage>
  );
}
