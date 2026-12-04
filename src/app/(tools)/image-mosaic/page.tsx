import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MosaicTool } from "./mosaic-tool";

export const metadata = toolMetadata("image-mosaic");

export default function Page() {
  return (
    <ToolPage slug="image-mosaic">
      <MosaicTool />
    </ToolPage>
  );
}
