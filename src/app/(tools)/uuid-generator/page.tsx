import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { UuidTool } from "./uuid-tool";

export const metadata = toolMetadata("uuid-generator");

export default function Page() {
  return (
    <ToolPage slug="uuid-generator">
      <UuidTool />
    </ToolPage>
  );
}
