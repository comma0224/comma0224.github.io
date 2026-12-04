import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PaceTool } from "./pace-tool";

export const metadata = toolMetadata("running-pace");

export default function Page() {
  return (
    <ToolPage slug="running-pace">
      <PaceTool />
    </ToolPage>
  );
}
