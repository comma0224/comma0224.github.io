import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { GifTool } from "./gif-tool";

export const metadata = toolMetadata("gif-maker");

export default function Page() {
  return (
    <ToolPage slug="gif-maker">
      <GifTool />
    </ToolPage>
  );
}
