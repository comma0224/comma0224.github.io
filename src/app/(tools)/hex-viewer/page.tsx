import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { HexTool } from "./hex-tool";

export const metadata = toolMetadata("hex-viewer");

export default function Page() {
  return (
    <ToolPage slug="hex-viewer">
      <HexTool />
    </ToolPage>
  );
}
