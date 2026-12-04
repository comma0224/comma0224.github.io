import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { HuntTimerTool } from "./hunt-timer-tool";

export const metadata = toolMetadata("maple-hunt-timer");

export default function Page() {
  return (
    <ToolPage slug="maple-hunt-timer">
      <HuntTimerTool />
    </ToolPage>
  );
}
