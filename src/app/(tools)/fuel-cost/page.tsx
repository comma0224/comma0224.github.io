import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FuelTool } from "./fuel-tool";

export const metadata = toolMetadata("fuel-cost");

export default function Page() {
  return (
    <ToolPage slug="fuel-cost">
      <FuelTool />
    </ToolPage>
  );
}
