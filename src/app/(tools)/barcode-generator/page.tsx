import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BarcodeTool } from "./barcode-tool";

export const metadata = toolMetadata("barcode-generator");

export default function Page() {
  return (
    <ToolPage slug="barcode-generator">
      <BarcodeTool />
    </ToolPage>
  );
}
