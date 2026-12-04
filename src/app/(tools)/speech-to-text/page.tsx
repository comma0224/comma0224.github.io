import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SttTool } from "./stt-tool";

export const metadata = toolMetadata("speech-to-text");

export default function Page() {
  return (
    <ToolPage slug="speech-to-text">
      <SttTool />
    </ToolPage>
  );
}
