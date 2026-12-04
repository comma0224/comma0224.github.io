import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MetronomeTool } from "./metronome-tool";

export const metadata = toolMetadata("metronome");

export default function Page() {
  return (
    <ToolPage slug="metronome">
      <MetronomeTool />
    </ToolPage>
  );
}
