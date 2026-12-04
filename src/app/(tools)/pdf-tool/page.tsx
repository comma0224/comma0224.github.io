import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PdfTool } from "./pdf-tool";

export const metadata = toolMetadata("pdf-tool");

export default function Page() {
  return (
    <ToolPage slug="pdf-tool">
      <PdfTool />
    </ToolPage>
  );
}
