import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CompatTool } from "./compat-tool";

export const metadata = toolMetadata("name-compatibility");

export default function Page() {
  return (
    <ToolPage slug="name-compatibility">
      <CompatTool />
    </ToolPage>
  );
}
