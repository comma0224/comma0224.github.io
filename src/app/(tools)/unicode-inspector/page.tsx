import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { UnicodeTool } from "./unicode-tool";

export const metadata = toolMetadata("unicode-inspector");

export default function Page() {
  return (
    <ToolPage slug="unicode-inspector">
      <UnicodeTool />
    </ToolPage>
  );
}
