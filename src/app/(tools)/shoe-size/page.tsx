import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ShoeTool } from "./shoe-tool";

export const metadata = toolMetadata("shoe-size");

export default function Page() {
  return (
    <ToolPage slug="shoe-size">
      <ShoeTool />
    </ToolPage>
  );
}
