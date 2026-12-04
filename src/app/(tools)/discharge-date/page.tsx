import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DischargeTool } from "./discharge-tool";

export const metadata = toolMetadata("discharge-date");

export default function Page() {
  return (
    <ToolPage slug="discharge-date">
      <DischargeTool />
    </ToolPage>
  );
}
