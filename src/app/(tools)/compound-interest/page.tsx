import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CompoundTool } from "./compound-tool";

export const metadata = toolMetadata("compound-interest");

export default function Page() {
  return (
    <ToolPage slug="compound-interest">
      <CompoundTool />
    </ToolPage>
  );
}
