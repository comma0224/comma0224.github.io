import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ErdTool } from "./erd-tool";

export const metadata = toolMetadata("erd-generator");

export default function Page() {
  return (
    <ToolPage slug="erd-generator">
      <ErdTool />
    </ToolPage>
  );
}
