import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MinesTool } from "./mines-tool";

export const metadata = toolMetadata("minesweeper");

export default function Page() {
  return (
    <ToolPage slug="minesweeper">
      <MinesTool />
    </ToolPage>
  );
}
