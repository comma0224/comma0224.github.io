import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { WeeklyTool } from "./maple-weekly-tool";

export const metadata = toolMetadata("maple-weekly");

export default function Page() {
  return (
    <ToolPage slug="maple-weekly">
      <WeeklyTool />
    </ToolPage>
  );
}
