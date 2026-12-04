import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PaletteTool } from "./palette-tool";

export const metadata = toolMetadata("color-palette");

export default function Page() {
  return (
    <ToolPage slug="color-palette">
      <PaletteTool />
    </ToolPage>
  );
}
