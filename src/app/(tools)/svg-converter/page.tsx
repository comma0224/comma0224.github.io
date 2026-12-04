import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SvgTool } from "./svg-tool";

export const metadata = toolMetadata("svg-converter");

export default function Page() {
  return (
    <ToolPage slug="svg-converter">
      <SvgTool />
    </ToolPage>
  );
}
