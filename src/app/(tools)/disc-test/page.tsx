import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DiscTool } from "./disc-tool";

export const metadata = toolMetadata("disc-test");

export default function Page() {
  return (
    <ToolPage slug="disc-test">
      <DiscTool />
    </ToolPage>
  );
}
