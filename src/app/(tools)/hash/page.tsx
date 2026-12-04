import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { HashTool } from "./hash-tool";

export const metadata = toolMetadata("hash");

export default function Page() {
  return (
    <ToolPage slug="hash">
      <HashTool />
    </ToolPage>
  );
}
