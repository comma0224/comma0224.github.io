import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { OcrTool } from "./ocr-tool";

export const metadata = toolMetadata("ocr");

export default function Page() {
  return (
    <ToolPage slug="ocr">
      <OcrTool />
    </ToolPage>
  );
}
