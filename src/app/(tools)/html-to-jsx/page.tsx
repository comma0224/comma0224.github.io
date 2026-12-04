import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { JsxTool } from "./jsx-tool";

export const metadata = toolMetadata("html-to-jsx");

export default function Page() {
  return (
    <ToolPage slug="html-to-jsx">
      <JsxTool />
    </ToolPage>
  );
}
