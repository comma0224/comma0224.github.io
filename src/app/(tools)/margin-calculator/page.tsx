import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MarginTool } from "./margin-tool";

export const metadata = toolMetadata("margin-calculator");

export default function Page() {
  return (
    <ToolPage slug="margin-calculator">
      <MarginTool />
    </ToolPage>
  );
}
