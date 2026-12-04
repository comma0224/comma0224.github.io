import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MicrowaveTool } from "./microwave-tool";

export const metadata = toolMetadata("microwave-time");

export default function Page() {
  return (
    <ToolPage slug="microwave-time">
      <MicrowaveTool />
    </ToolPage>
  );
}
