import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { AbilityTool } from "./ability-tool";

export const metadata = toolMetadata("maple-ability");

export default function Page() {
  return (
    <ToolPage slug="maple-ability">
      <AbilityTool />
    </ToolPage>
  );
}
