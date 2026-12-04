import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { GameTool } from "./game-tool";

export const metadata = toolMetadata("game-2048");

export default function Page() {
  return (
    <ToolPage slug="game-2048">
      <GameTool />
    </ToolPage>
  );
}
