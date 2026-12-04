import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { AnxietyTool } from "./anxiety-tool";

export const metadata = toolMetadata("anxiety-test");

export default function Page() {
  return (
    <ToolPage slug="anxiety-test">
      <AnxietyTool />
    </ToolPage>
  );
}
