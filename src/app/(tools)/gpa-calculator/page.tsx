import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { GpaTool } from "./gpa-tool";

export const metadata = toolMetadata("gpa-calculator");

export default function Page() {
  return (
    <ToolPage slug="gpa-calculator">
      <GpaTool />
    </ToolPage>
  );
}
