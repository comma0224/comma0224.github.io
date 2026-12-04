import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PropsTool } from "./props-tool";

export const metadata = toolMetadata("properties-yaml");

export default function Page() {
  return (
    <ToolPage slug="properties-yaml">
      <PropsTool />
    </ToolPage>
  );
}
