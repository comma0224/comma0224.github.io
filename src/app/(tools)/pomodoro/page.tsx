import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PomodoroTool } from "./pomodoro-tool";

export const metadata = toolMetadata("pomodoro");

export default function Page() {
  return (
    <ToolPage slug="pomodoro">
      <PomodoroTool />
    </ToolPage>
  );
}
