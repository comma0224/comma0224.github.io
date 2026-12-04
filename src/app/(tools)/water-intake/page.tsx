import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { WaterTool } from "./water-tool";

export const metadata = toolMetadata("water-intake");

export default function Page() {
  return (
    <ToolPage slug="water-intake">
      <WaterTool />
    </ToolPage>
  );
}
