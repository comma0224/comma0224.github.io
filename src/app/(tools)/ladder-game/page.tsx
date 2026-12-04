import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { LadderTool } from "./ladder-tool";

export const metadata = toolMetadata("ladder-game");

export default function Page() {
  return (
    <ToolPage slug="ladder-game">
      <LadderTool />
    </ToolPage>
  );
}
