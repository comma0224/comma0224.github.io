import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MoodTool } from "./mood-tool";

export const metadata = toolMetadata("mood-check");

export default function Page() {
  return (
    <ToolPage slug="mood-check">
      <MoodTool />
    </ToolPage>
  );
}
