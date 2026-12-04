import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MeterTool } from "./meter-tool";

export const metadata = toolMetadata("noise-meter");

export default function Page() {
  return (
    <ToolPage slug="noise-meter">
      <MeterTool />
    </ToolPage>
  );
}
