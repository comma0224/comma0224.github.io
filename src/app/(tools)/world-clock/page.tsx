import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ClockTool } from "./clock-tool";

export const metadata = toolMetadata("world-clock");

export default function Page() {
  return (
    <ToolPage slug="world-clock">
      <ClockTool />
    </ToolPage>
  );
}
