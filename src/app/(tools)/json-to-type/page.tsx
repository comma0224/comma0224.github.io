import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TypeTool } from "./type-tool";

export const metadata = toolMetadata("json-to-type");

export default function Page() {
  return (
    <ToolPage slug="json-to-type">
      <TypeTool />
    </ToolPage>
  );
}
