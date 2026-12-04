import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { AsciiTool } from "./ascii-tool";

export const metadata = toolMetadata("ascii-art");

export default function Page() {
  return (
    <ToolPage slug="ascii-art">
      <AsciiTool />
    </ToolPage>
  );
}
