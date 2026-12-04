import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { NoiseTool } from "./noise-tool";

export const metadata = toolMetadata("white-noise");

export default function Page() {
  return (
    <ToolPage slug="white-noise">
      <NoiseTool />
    </ToolPage>
  );
}
