import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RunnerGameTool } from "./runner-game-tool";

export const metadata = toolMetadata("runner-game");

export default function Page() {
  return (
    <ToolPage slug="runner-game">
      <RunnerGameTool />
    </ToolPage>
  );
}
