import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CubeTool } from "./cube-tool";

export const metadata = toolMetadata("maple-cube");

export default function Page() {
  return (
    <ToolPage slug="maple-cube">
      <CubeTool />
    </ToolPage>
  );
}
