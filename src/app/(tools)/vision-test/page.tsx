import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { VisionTool } from "./vision-tool";

export const metadata = toolMetadata("vision-test");

export default function Page() {
  return (
    <ToolPage slug="vision-test">
      <VisionTool />
    </ToolPage>
  );
}
