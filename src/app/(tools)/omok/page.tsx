import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { OmokTool } from "./omok-tool";

export const metadata = toolMetadata("omok");

export default function Page() {
  return (
    <ToolPage slug="omok">
      <OmokTool />
    </ToolPage>
  );
}
