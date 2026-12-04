import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ChmodTool } from "./chmod-tool";

export const metadata = toolMetadata("chmod-calculator");

export default function Page() {
  return (
    <ToolPage slug="chmod-calculator">
      <ChmodTool />
    </ToolPage>
  );
}
