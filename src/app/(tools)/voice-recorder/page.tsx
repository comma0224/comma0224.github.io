import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { VoiceTool } from "./voice-tool";

export const metadata = toolMetadata("voice-recorder");

export default function Page() {
  return (
    <ToolPage slug="voice-recorder">
      <VoiceTool />
    </ToolPage>
  );
}
