import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { StatusTool } from "./status-tool";

export const metadata = toolMetadata("http-status");

export default function Page() {
  return (
    <ToolPage slug="http-status">
      <StatusTool />
    </ToolPage>
  );
}
