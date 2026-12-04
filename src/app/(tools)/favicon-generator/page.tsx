import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FaviconTool } from "./favicon-tool";

export const metadata = toolMetadata("favicon-generator");

export default function Page() {
  return (
    <ToolPage slug="favicon-generator">
      <FaviconTool />
    </ToolPage>
  );
}
