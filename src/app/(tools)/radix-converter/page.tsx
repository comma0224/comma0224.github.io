import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RadixTool } from "./radix-tool";

export const metadata = toolMetadata("radix-converter");

export default function Page() {
  return (
    <ToolPage slug="radix-converter">
      <RadixTool />
    </ToolPage>
  );
}
