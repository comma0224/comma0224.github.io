import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { GradeTool } from "./grade-tool";

export const metadata = toolMetadata("school-grade");

export default function Page() {
  return (
    <ToolPage slug="school-grade">
      <GradeTool />
    </ToolPage>
  );
}
