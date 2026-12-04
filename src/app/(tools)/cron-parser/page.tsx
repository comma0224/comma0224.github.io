import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CronTool } from "./cron-tool";

export const metadata = toolMetadata("cron-parser");

export default function Page() {
  return (
    <ToolPage slug="cron-parser">
      <CronTool />
    </ToolPage>
  );
}
