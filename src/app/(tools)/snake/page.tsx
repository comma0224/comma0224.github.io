import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SnakeTool } from "./snake-tool";

export const metadata = toolMetadata("snake");

export default function Page() {
  return (
    <ToolPage slug="snake">
      <SnakeTool />
    </ToolPage>
  );
}
