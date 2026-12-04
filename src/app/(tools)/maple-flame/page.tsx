import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FlameTool } from "./flame-tool";

export const metadata = toolMetadata("maple-flame");

export default function Page() {
  return (
    <ToolPage slug="maple-flame">
      <FlameTool />
    </ToolPage>
  );
}
