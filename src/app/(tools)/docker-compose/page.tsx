import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ComposeTool } from "./compose-tool";

export const metadata = toolMetadata("docker-compose");

export default function Page() {
  return (
    <ToolPage slug="docker-compose">
      <ComposeTool />
    </ToolPage>
  );
}
