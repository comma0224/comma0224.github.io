import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CharsTool } from "./chars-tool";

export const metadata = toolMetadata("special-chars");

export default function Page() {
  return (
    <ToolPage slug="special-chars">
      <CharsTool />
    </ToolPage>
  );
}
