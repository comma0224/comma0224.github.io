import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { UnitTool } from "./unit-tool";

export const metadata = toolMetadata("unit-converter");

export default function Page() {
  return (
    <ToolPage slug="unit-converter">
      <UnitTool />
    </ToolPage>
  );
}
