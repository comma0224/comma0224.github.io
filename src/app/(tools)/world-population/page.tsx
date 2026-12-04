import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PopulationTool } from "./population-tool";

export const metadata = toolMetadata("world-population");

export default function Page() {
  return (
    <ToolPage slug="world-population">
      <PopulationTool />
    </ToolPage>
  );
}
