import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SpeechTool } from "./speech-tool";

export const metadata = toolMetadata("text-to-speech");

export default function Page() {
  return (
    <ToolPage slug="text-to-speech">
      <SpeechTool />
    </ToolPage>
  );
}
