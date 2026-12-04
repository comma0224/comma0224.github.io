import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { AlcoholTool } from "./alcohol-tool";

export const metadata = toolMetadata("alcohol-calculator");

export default function Page() {
  return (
    <ToolPage slug="alcohol-calculator">
      <AlcoholTool />
    </ToolPage>
  );
}
