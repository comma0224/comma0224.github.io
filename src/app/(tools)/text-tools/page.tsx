import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TextTool } from "./text-tool";

export const metadata = toolMetadata("text-tools");

export default function Page() {
  return (
    <ToolPage slug="text-tools">
      <TextTool />
    </ToolPage>
  );
}
