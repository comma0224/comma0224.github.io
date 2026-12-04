import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DueTool } from "./due-tool";

export const metadata = toolMetadata("due-date");

export default function Page() {
  return (
    <ToolPage slug="due-date">
      <DueTool />
    </ToolPage>
  );
}
