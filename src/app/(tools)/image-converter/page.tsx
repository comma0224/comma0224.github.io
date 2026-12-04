import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ConverterTool } from "./converter-tool";

export const metadata = toolMetadata("image-converter");

export default function Page() {
  return (
    <ToolPage slug="image-converter">
      <ConverterTool />
    </ToolPage>
  );
}
