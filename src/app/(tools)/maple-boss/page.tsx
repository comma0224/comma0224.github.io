import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BossTool } from "./boss-tool";

export const metadata = toolMetadata("maple-boss");

export default function Page() {
  return (
    <ToolPage slug="maple-boss">
      <BossTool />
    </ToolPage>
  );
}
