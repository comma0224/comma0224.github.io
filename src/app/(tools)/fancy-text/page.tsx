import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FancyTool } from "./fancy-tool";

export const metadata = toolMetadata("fancy-text");

export default function Page() {
  return (
    <ToolPage slug="fancy-text">
      <FancyTool />
    </ToolPage>
  );
}
