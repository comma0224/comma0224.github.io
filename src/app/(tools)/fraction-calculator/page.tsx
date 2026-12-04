import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FracTool } from "./frac-tool";

export const metadata = toolMetadata("fraction-calculator");

export default function Page() {
  return (
    <ToolPage slug="fraction-calculator">
      <FracTool />
    </ToolPage>
  );
}
