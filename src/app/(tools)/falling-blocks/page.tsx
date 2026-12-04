import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FallingBlocksTool } from "./falling-blocks-tool";

export const metadata = toolMetadata("falling-blocks");

export default function Page() {
  return (
    <ToolPage slug="falling-blocks">
      <FallingBlocksTool />
    </ToolPage>
  );
}
