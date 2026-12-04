import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { LogTool } from "./log-tool";

export const metadata = toolMetadata("log-analyzer");

export default function Page() {
  return (
    <ToolPage slug="log-analyzer">
      <LogTool />
    </ToolPage>
  );
}
