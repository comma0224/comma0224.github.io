import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MorseTool } from "./morse-tool";

export const metadata = toolMetadata("morse-code");

export default function Page() {
  return (
    <ToolPage slug="morse-code">
      <MorseTool />
    </ToolPage>
  );
}
