import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SpellTool } from "./spell-tool";

export const metadata = toolMetadata("spell-check");

export default function Page() {
  return (
    <ToolPage slug="spell-check">
      <SpellTool />
    </ToolPage>
  );
}
