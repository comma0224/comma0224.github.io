import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MergeTool } from "./merge-tool";

export const metadata = toolMetadata("image-merge");

export default function Page() {
  return (
    <ToolPage slug="image-merge">
      <MergeTool />
    </ToolPage>
  );
}
