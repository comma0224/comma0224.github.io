import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ScannerTool } from "./scanner-tool";

export const metadata = toolMetadata("qr-scanner");

export default function Page() {
  return (
    <ToolPage slug="qr-scanner">
      <ScannerTool />
    </ToolPage>
  );
}
