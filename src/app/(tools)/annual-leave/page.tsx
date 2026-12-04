import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { LeaveTool } from "./leave-tool";

export const metadata = toolMetadata("annual-leave");

export default function Page() {
  return (
    <ToolPage slug="annual-leave">
      <LeaveTool />
    </ToolPage>
  );
}
