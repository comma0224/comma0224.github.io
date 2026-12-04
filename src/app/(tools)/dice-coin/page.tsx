import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DiceTool } from "./dice-tool";

export const metadata = toolMetadata("dice-coin");

export default function Page() {
  return (
    <ToolPage slug="dice-coin">
      <DiceTool />
    </ToolPage>
  );
}
