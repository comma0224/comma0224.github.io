import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ReferenceTool } from "./reference-tool";

export const metadata = toolMetadata("dev-reference");

export default function Page() {
  return (
    <ToolPage slug="dev-reference">
      <ReferenceTool />
    </ToolPage>
  );
}
