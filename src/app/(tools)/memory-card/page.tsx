import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MemoryCardTool } from "./memory-card-tool";

export const metadata = toolMetadata("memory-card");

export default function Page() {
  return (
    <ToolPage slug="memory-card">
      <MemoryCardTool />
    </ToolPage>
  );
}
