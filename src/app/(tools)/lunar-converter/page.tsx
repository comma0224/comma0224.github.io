import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { LunarTool } from "./lunar-tool";

export const metadata = toolMetadata("lunar-converter");

export default function Page() {
  return (
    <ToolPage slug="lunar-converter">
      <LunarTool />
    </ToolPage>
  );
}
