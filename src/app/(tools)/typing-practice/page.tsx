import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TypingTool } from "./typing-tool";

export const metadata = toolMetadata("typing-practice");

export default function Page() {
  return (
    <ToolPage slug="typing-practice">
      <TypingTool />
    </ToolPage>
  );
}
