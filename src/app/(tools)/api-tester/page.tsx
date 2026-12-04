import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ApiTool } from "./api-tool";

export const metadata = toolMetadata("api-tester");

export default function Page() {
  return (
    <ToolPage slug="api-tester">
      <ApiTool />
    </ToolPage>
  );
}
