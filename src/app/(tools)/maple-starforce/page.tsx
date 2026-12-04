import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { StarforceTool } from "./starforce-tool";

export const metadata = toolMetadata("maple-starforce");

export default function Page() {
  return (
    <ToolPage slug="maple-starforce">
      <StarforceTool />
    </ToolPage>
  );
}
