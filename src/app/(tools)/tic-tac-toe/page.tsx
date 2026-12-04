import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TicTacToeTool } from "./tic-tac-toe-tool";

export const metadata = toolMetadata("tic-tac-toe");

export default function Page() {
  return (
    <ToolPage slug="tic-tac-toe">
      <TicTacToeTool />
    </ToolPage>
  );
}
