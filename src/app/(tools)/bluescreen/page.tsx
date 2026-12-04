import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BluescreenTool } from "./bluescreen-tool";

export const metadata = toolMetadata("bluescreen");

export default function Page() {
  return (
    <ToolPage slug="bluescreen">
      <BluescreenTool />
    </ToolPage>
  );
}
