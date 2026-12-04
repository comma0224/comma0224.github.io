import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TimeTool } from "./time-tool";

export const metadata = toolMetadata("time-sync");

export default function Page() {
  return (
    <ToolPage slug="time-sync">
      <TimeTool />
    </ToolPage>
  );
}
