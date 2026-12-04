import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ColorTool } from "./color-tool";

export const metadata = toolMetadata("color-converter");

export default function Page() {
  return (
    <ToolPage slug="color-converter">
      <ColorTool />
    </ToolPage>
  );
}
